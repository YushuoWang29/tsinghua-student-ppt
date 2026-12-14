"""Validate one library contract per slide against actual OOXML objects."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from posixpath import dirname, join, normpath
import sys
from xml.etree import ElementTree as ET
import zipfile

sys.dont_write_bytecode = True
from atlas import BASE, read, locks, digest
import palette

NS = {"p": "http://schemas.openxmlformats.org/presentationml/2006/main",
      "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
      "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}
RID = "{"+NS["r"]+"}id"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2)+"\n", "utf-8")


def filled(s):
    return isinstance(s, str) and s.strip() not in ("", "-", "无", "略", "待填", "自拟", "同上", "TODO")


def contract(cards):
    rules = locks(cards)
    require(rules and set(rules) == set(cards), "此库缺少同版本的实测约束，限阅读，不能制片")
    for key, rule in rules.items():
        names = set()
        require(filled(rule["must"]) and len(rule["anchors"]) >= 5, key+" 约束不完整")
        for name, kind, x, y, w, h in rule["anchors"]:
            require(name not in names and filled(name) and kind in ("text","pic","shape","any")
                    and w >= 0 and h >= 0 and w+h > 0, key+" 锚点格式或重名 "+str(name))
            names.add(name)
    return rules


def init(cards, ids, palette_id="", delivery="live"):
    require(ids and all(key in cards for key in ids), "请按页序提供有效 S 编号")
    require(delivery in ("live", "reading"), "交付方式应为 live 或 reading")
    extra = {"speech": ""} if delivery == "live" else {}
    return dict(library=digest(cards), palette=palette_id, delivery=delivery, pages=[
        dict(id=key, task="", alternative="", why_rejected="", mapping="", sources=[], reading="", **extra)
        for key in ids])


def preflight(cards, plan):
    require(plan["library"] == digest(cards), "所用库已经变化，按本次库重新试填")
    palette.selected(plan)
    # Plans exported before dev.7 have no delivery field.
    delivery = plan.get("delivery", "legacy")
    if "delivery" in plan:
        require(delivery in ("live", "reading"), "交付方式应为 live 或 reading")
    pages = plan["pages"]
    require(isinstance(pages, list) and pages, "缺少页面")
    for i, row in enumerate(pages, 1):
        key = row["id"]
        msg = f"第 {i} 页 {key} "
        require(key in cards, msg+"未绑定本库版式")
        require(row["alternative"] in cards and key != row["alternative"], msg+"缺少另一个真实候选")
        for k in ("task", "why_rejected", "mapping", "reading"):
            require(filled(row[k]), msg+"缺少 "+k)
        require(isinstance(row["sources"], list) and row["sources"] and all(map(filled, row["sources"])),
                msg+"缺少材料出处")
        if delivery == "live" or ("delivery" not in plan and "speech" in row):
            require(filled(row.get("speech")), msg+"缺少本页讲稿或停留说明 speech")
        if [r["id"] for r in pages[:i-1]].count(key):
            require(filled(row.get("repeat")), msg+"重复用版须说明与前页同位追踪的必要性")
    return pages


def ordered(z):
    root = ET.fromstring(z.read("ppt/presentation.xml"))
    size = root.find("p:sldSz", NS)
    w, h = int(size.get("cx")), int(size.get("cy"))
    require(w > 0 and h > 0 and abs(w / h - 16/9) < .002, "画幅须为 16:9")
    rs = ET.fromstring(z.read("ppt/_rels/presentation.xml.rels"))
    targets = {r.get("Id"):r.get("Target") for r in rs if r.get("Type","").endswith("/slide")}
    files = [normpath(join("ppt", targets[r.get(RID)])).lstrip("/")
             for r in root.findall("p:sldIdLst/p:sldId", NS)]
    require(len(files)==len(set(files)), "存在重复幻灯片引用")
    return files, (1600/w, 900/h)


def objects(z, file, scale):
    root = ET.fromstring(z.read(file))
    require(root.get("show","1") not in ("0","false"), file+" 存在隐藏页")
    folder = dirname(file)
    relfile = join(folder, "_rels", file.split("/")[-1]+".rels")
    imgs = {}
    if relfile in z.namelist():
        for r in ET.fromstring(z.read(relfile)):
            if r.get("Type","").endswith("/image") and r.get("TargetMode") != "External":
                imgs[r.get("Id")] = normpath(join(folder,r.get("Target"))).lstrip("/")
    result = []
    for node in root.find("p:cSld/p:spTree", NS):
        tag = node.tag.split("}")[-1]
        if tag in ("nvGrpSpPr","grpSpPr","extLst"):
            continue
        require(tag in ("sp","pic","cxnSp","graphicFrame"),file+" 请展开对象组，直接放置原生对象 "+tag)
        label = node.find(".//p:cNvPr",NS)
        require(label is not None and label.get("hidden","0") not in ("1","true"), file+" 隐藏对象")
        xf = node.find("p:spPr/a:xfrm",NS) if tag != "graphicFrame" else node.find("p:xfrm",NS)
        require(xf is not None, file+" 缺少显式对象外框 "+label.get("name",""))
        off, ext = xf.find("a:off",NS), xf.find("a:ext",NS)
        box = [round(int(o.get(k))*a,2) for o,k,a in
               ((off,"x",scale[0]),(off,"y",scale[1]),(ext,"cx",scale[0]),(ext,"cy",scale[1]))]
        txt = "".join(t.text or "" for t in node.findall(".//a:t",NS)).strip()
        kind = "text" if txt else "shape"
        media = ""
        if tag == "pic":
            blip = node.find(".//a:blip", NS)
            media = imgs.get(blip.get("{"+NS["r"]+"}embed")) if blip is not None else None
            require(media and media in z.namelist() and z.getinfo(media).file_size, file+" 图片缺失")
            kind = "pic"
        elif tag=="graphicFrame":
            kind="graphic"
        elif not txt and node.find("p:spPr/a:noFill",NS) is not None and (
                node.find("p:spPr/a:ln/a:noFill",NS) is not None or node.find("p:spPr/a:ln",NS) is None):
            continue
        result.append(dict(id=label.get("id"), name=label.get("name",""), kind=kind, box=box,
                           text=txt, media=media))
    return result


def distance(anchor, obj):
    _, kind, x, y, w, h = anchor
    a,b,c,d = obj["box"]
    if kind != "any" and obj["kind"] != kind:
        return None
    if kind == "text":
        if min(c,d) < 4 or not (x-3 <= a+c/2 <= x+w+3 and y-3 <= b+d/2 <= y+h+3):
            return None
        if max(x-a,y-b,a+c-x-w,b+d-y-h)>16:
            return None
        return abs(a+c/2-x-w/2)+abs(b+d/2-y-h/2)
    error = max(abs(a-x),abs(b-y),abs(a+c-x-w),abs(b+d-y-h))
    if error > 14 or c < .65*w or d < .65*h and h>8:
        if not (error<=14 and (w<=8 or h<=8) and max(c,d) >= .8*max(w,h)):
            return None
    return error


def match(anchors, objs):
    # Assign each distinct physical shape at most once, even for overlapping labels.
    edges = {i:sorted((v,j) for j,o in enumerate(objs) if (v:=distance(anchor,o)) is not None)
             for i,anchor in enumerate(anchors)}
    owners = {}
    def place(i, used):
        for _,j in edges[i]:
            if j in used:
                continue
            used.add(j)
            if j not in owners or place(owners[j],used):
                owners[j] = i
                return True
        return False
    for i in sorted(edges, key=lambda i:len(edges[i])):
        place(i,set())
    return {i:j for j,i in owners.items()}


def speech_review(speech, objects):
    """Only flag a literal reproduction. Captions or quotes may overlap legitimately."""
    def compact(s):
        return "".join(c for c in s if c.isalnum()).casefold()
    spoken = compact(speech)
    visible = "".join(compact(o["text"]) for o in objects if o["kind"] != "pic")
    return dict(spoken_chars=len(spoken), visible_chars=len(visible),
                full_text_visible=bool(spoken and spoken in visible))


def inspect(deck, rules, pages):
    report = dict(pptx_sha256=sha256(deck.read_bytes()).hexdigest(), pages=[], issues=[])
    with zipfile.ZipFile(deck) as z:
        files, scale = ordered(z)
        require(len(files)==len(pages),f"页数不符，PPT 有 {len(files)} 页，清单有 {len(pages)} 页")
        for n,(file,p) in enumerate(zip(files,pages),1):
            key=p["id"]
            objs=objects(z,file,scale)
            anchors=rules[key]["anchors"]
            pairs=match(anchors,objs)
            label=f"{n:02} {key}"
            details=[]
            if not any(o["kind"]=="text" for o in objs):
                report["issues"].append(label+" 没有可编辑文字")
            for i,row in enumerate(anchors):
                o=objs[pairs[i]] if i in pairs else None
                if o is None:
                    report["issues"].append(label+" 缺失或偏离 "+str(row))
                details.append(dict(target=row, actual=o))
            for j,o in enumerate(objs):
                if j not in pairs.values() and o["kind"]=="pic" and o["box"][2]*o["box"][3]>.5*1600*900:
                    report["issues"].append(label+" 未约定的大幅图片 "+o["name"])
            report["pages"].append(dict(page=n,part=file,id=key,must=rules[key]["must"],matched=len(pairs),
                                        anchors=details,other=[o for j,o in enumerate(objs) if j not in pairs.values()]))
            if filled(p.get("speech")):
                review = speech_review(p["speech"], objs)
                report["pages"][-1]["speech_review"] = review
                if review["full_text_visible"]:
                    print(label, "讲稿全文也出现在可见文字中，请核实是否需要同步阅读。")
            print(label, f"{len(pairs)}/{len(anchors)}")
    return report


def main():
    if hasattr(sys.stdout,"reconfigure"):
        sys.stdout.reconfigure(encoding="utf8")
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("action",choices=("init","plan","check"))
    ap.add_argument("manifest",type=Path)
    ap.add_argument("items",nargs="*")
    ap.add_argument("--palette",help="init 选定全稿配色编号")
    ap.add_argument("--delivery",choices=("live", "reading"),help="init 默认现场讲稿 live，独立阅读稿用 reading")
    ap.add_argument("--study",type=Path)
    ap.add_argument("--out",type=Path)
    args=ap.parse_args()
    try:
        cards=read(args.study or BASE)
        rules=contract(cards)
        if args.action=="init":
            require(not args.manifest.exists(),"已有清单，请换新路径")
            task=init(cards,args.items,args.palette or "",args.delivery or "live")
            palette.selected(task)
            save(args.manifest,task)
            return
        require(args.delivery is None,"请在计划中设定交付方式")
        require(args.palette is None,"全稿配色请在计划中选定")
        plan=json.loads(args.manifest.read_text("utf-8-sig"))
        pages=preflight(cards,plan)
        if "delivery" not in plan:
            print("兼容旧清单，未验证讲稿字段。现场重做时请补 delivery 和 speech。")
        if args.action=="plan":
            require(not args.items,"plan 只需清单")
            print(len(pages),"页清单字段齐备。逐页人工核对试填关系。")
            return
        require(len(args.items)==1 and args.out,"check 需要成片路径及 --out 核验.json")
        deck=Path(args.items[0])
        require(args.out.resolve() not in {f.resolve() for f in (args.manifest,deck,palette.sidecar(deck),args.study or BASE,palette.CATALOG)},
                "核验输出不能覆盖输入")
        result=inspect(deck,rules,pages)
        result["colors"]=palette.inspect(plan,deck,result)
        result["issues"].extend(result["colors"]["issues"])
        result.update(library=digest(cards),plan_sha256=sha256(args.manifest.read_bytes()).hexdigest())
        save(args.out,result)
        if result["issues"]:
            raise ValueError("\n".join(result["issues"]))
        print("关键对象定位与显式配色核验通过。仍须看静态画面复核身份、层次、图文关系、遮挡与可读性。")
    except (ValueError, TypeError, IndexError, AttributeError, OSError, KeyError, ET.ParseError, zipfile.BadZipFile) as e:
        ap.error(str(e))


if __name__=="__main__":
    main()
