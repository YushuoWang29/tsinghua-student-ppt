"""Compile semantic color placeholders into one palette for the whole presentation.

Only explicit drawing colors in slides and native charts are changed. Image bytes,
transparency, slide geometry, notes, references and master artwork are untouched.
"""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import sys
from xml.etree import ElementTree as ET
import zipfile

sys.dont_write_bytecode = True
CATALOG = Path(__file__).resolve().parents[1] / "references/palettes.json"
ROLES = ("纸面色 浅底色 标题色 正文色 次文色 题带色 题带字色 副题带色 副题带字色 强调色 "
         "线条色 辅助线色 深底色 反白色 亮强调色 蒙层色 渐变尾色 图表甲色 图表乙色 图表丙色 图表丁色").split()
# Distinct intermediate codes preserve intent even when the selected colors coincide.
def tokens():
    return {key:f"01FD{i:02X}" for i,key in enumerate(ROLES,1)}


def load(f):
    return json.loads(Path(f).read_text("utf-8-sig"))


def need(test,message):
    if not test:
        raise ValueError(message)


def contrast(fg,bg):
    def lum(s):
        rgb=[x/255 for x in bytes.fromhex(s)]
        return sum(a*(x/12.92 if x<=0.04045 else ((x+.055)/1.055)**2.4)
                   for x,a in zip(rgb,(.2126,.7152,.0722)))
    a,b=sorted((lum(fg),lum(bg)))
    return (b+.05)/(a+.05)


def validate(item):
    rgb=item["colors"]
    need(set(rgb)==set(ROLES)==set(item["origin"]), "配色角色或来源不完整")
    need(all(re.fullmatch("[0-9A-F]{6}",v) and v not in tokens().values() for v in rgb.values()),
         "颜色须为六位 RGB")
    need(all(isinstance(note,str) and note.strip() for note in item["origin"].values()), "缺少用色依据")
    need(rgb['题带色']!=rgb['渐变尾色'], "渐变起止两色相同")
    need(len(set(rgb[r] for r in ROLES[-4:]))==4, "图表四组用色重复")
    for bg,roles in [("题带色",["题带字色"]),("副题带色",["副题带字色"]),
                     ("纸面色",["正文色","标题色","次文色","强调色"]),
                     ("浅底色",["正文色","标题色","次文色","强调色"]),
                     ("深底色",["反白色","亮强调色"])]:
        for role in roles:
            need(contrast(rgb[role],rgb[bg]) >= 4.5, f"{role}与{bg}对比不足，请校对库")
    return item


def catalog():
    records=load(CATALOG)
    need(records and all(re.fullmatch('[TC][0-9]{2}',k) for k in records), "配色库格式错误")
    return {key:validate(item) for key,item in records.items()}


def selected(plan):
    key=plan.get("palette")
    lib=catalog()
    need(isinstance(key,str) and key in lib, "请选择全稿配色编号 "+", ".join(lib))
    need(not any(k in plan for k in ("theme","colors","paletteOverrides")), "请移除另设的色表，只用 palette 编号")
    for i,page in enumerate(plan.get("pages",[]),1):
        need(not any(k in page for k in ("palette","theme","colors","paletteOverrides")),
             f"第 {i} 页存在局部配色覆盖")
    return key,lib[key]


PART = re.compile(r"ppt/(slides/slide\d+|charts/chart\d+)\.xml$")
# Replace only six ASCII digits on srgbClr nodes. Keep prefixes and mc:Ignorable intact.
SITE = re.compile(rb"""<(?:[\w.-]+:)?srgbClr\b[^<>]*?\bval\s*=\s*["']([0-9A-Fa-f]{6})["']""")
NS = "http://schemas.openxmlformats.org/drawingml/2006/main"


def sites(data,part):
    """Yield normalized site identities, including run/line/fill and owning shape."""
    root=ET.fromstring(data)
    def walk(n, owner="", channel="fill", style=False):
        local=n.tag.rsplit("}",1)[-1]
        if local in ("sp","cxnSp","pic","graphicFrame"):
            label=n.find(".//{*}cNvPr")
            if label is not None:
                owner=label.get("id","")
        if local in ("txBody","rPr","defRPr","endParaRPr"):channel="text"
        if local=="ln":channel="line"
        if local in ("outerShdw","innerShdw","glow"):channel="effect"
        if local in ("bg","bgPr"):channel="background"
        if local=="style":style=True
        if n.tag=="{"+NS+"}srgbClr":
            need(all(x.tag.split("}")[-1] in ("alpha","alphaMod","alphaOff") for x in n),
                 part+" 颜色仅允许透明度变化，渐变两端分别绑定")
            yield [owner,channel,n.get("val","").upper()]
        elif local in ("schemeClr","sysClr","prstClr","scrgbClr","hslClr") and not style:
            raise ValueError(f"{part} 对象 {owner} {channel} 含主题或系统色，请显式指定角色")
        for child in n:
            yield from walk(child,owner,channel,style)
    entries=list(walk(root))
    found=[m[1].decode().upper() for m in SITE.finditer(data)]
    need(found==[x[-1] for x in entries],part+" 色值节点格式无法可靠解析")
    return entries


def sidecar(path):
    path=Path(path)
    return path.with_suffix(".palette.json")


def convert(plan,source,dest):
    """Resolve tokens. A second invocation on the same draft can use another theme."""
    key,item=selected(plan)
    by_token={v:k for k,v in tokens().items()}
    source,dest=Path(source),Path(dest)
    need(source.resolve()!=dest.resolve() and dest.suffix.lower()==".pptx","请输出到独立 .pptx")
    data_map={}
    record={"palette":key,"parts":{}}
    with zipfile.ZipFile(source) as z:
        for part in z.namelist():
            if not PART.fullmatch(part):continue
            data=z.read(part)
            rows=sites(data,part)
            mapping=[]
            for owner,channel,num in rows:
                need(num in by_token, f"{part} 对象 {owner} {channel} 有直接色值 {num}，请改为角色")
                mapping.append([owner,channel,by_token[num]])
            record["parts"][part]=mapping
            data_map[part]=SITE.sub(lambda m:m[0][:-7]+item["colors"][by_token[m[1].decode().upper()]].encode()+m[0][-1:],data)
        need(any(record["parts"].values()),"未找到任何显式配色角色")
        with zipfile.ZipFile(dest,'w') as out:
            for node in z.infolist():
                out.writestr(node,data_map[node.filename] if node.filename in data_map else z.read(node))
    record["pptx_sha256"]=hashlib.sha256(dest.read_bytes()).hexdigest()
    sidecar(dest).write_text(json.dumps(record,ensure_ascii=False,indent=1)+"\n","utf8")
    return record


def inspect(plan,path,geometry=None):
    """Read final XML back, not just the plan. geometry is the strict.py match report."""
    key,item=selected(plan)
    record=load(sidecar(path))
    need(record["palette"]==key,"成片与计划的全稿配色不同")
    counts=Counter()
    issues=[]
    with zipfile.ZipFile(path) as z:
        parts={p for p in z.namelist() if PART.fullmatch(p)}
        need(parts==set(record["parts"]),"色彩记录与成片部件不一致")
        for part in sorted(parts):
            events=sites(z.read(part),part)
            mapping=record["parts"][part]
            need(events or not part.startswith('ppt/slides/'),part+' 没有已绑定的显式颜色')
            need(len(events)==len(mapping),part+" 颜色节点数有变")
            for (owner,ch,num),(who,channel,role) in zip(events,mapping):
                need([owner,ch]==[who,channel] and role in ROLES,part+" 对象或通道不匹配")
                counts[role]+=1
                if num!=item["colors"][role]:
                    issues.append(f"{part} 对象 {owner} 的{role}实为 {num}，应为 "+item["colors"][role])
    if geometry:
        for page in geometry["pages"]:
            mapping=record["parts"][page["part"]]
            if page["id"] in ("S015","S023"):
                gradients={}
                for who,ch,r in mapping:
                    if ch in ("fill","background"):
                        gradients.setdefault(who,[]).append(r)
                if not any({"题带色","渐变尾色"} <= set(row) for row in gradients.values()):
                    issues.append(f"第 {page['page']} 页内页外缘应从题带色渐变到渐变尾色")
            for pair in page["anchors"]:
                if not pair['actual']:continue
                allowed=required_role(page["id"],pair['target'][0])
                if not allowed:continue
                channel,role=allowed
                owner=pair["actual"]["id"]
                roles=[r for who,ch,r in mapping if owner==who and ch in channel]
                if not roles or set(roles)!={role}:
                    issues.append(f"第 {page['page']} 页 {pair['target'][0]} 应绑定{role}，实为 {roles}")
    if record["pptx_sha256"]!=hashlib.sha256(Path(path).read_bytes()).hexdigest():
        issues.append("成片与配色记录指纹有变化，请从角色底稿重新生成")
    return {"palette":key,"name":item["name"],"counts":dict(counts),"issues":issues,
            "scope":"静态页和原生图表的显式颜色。照片、截图、母版和继承样式另行目检。"}


def required_role(key,name):
    """Invariant anchor roles. The text descriptions cover uncaptured details."""
    if re.fullmatch(r"(页眉通栏线|通栏线|贯通分隔线|通栏题底|图下题带\d+|图题带\d+|题带\d+|"
                    r"(案例)?骑边题签\d+|分组底带\d+|左题带|右题带)",name):
        return (("fill","line") if "线" in name else ("fill",)), "题带色"
    if re.fullmatch("轴签底[一二三]",name):return ("fill",),"副题带色"
    if key=="S029" and re.fullmatch("[甲乙丙]身份",name):return ("text",),"副题带字色"
    if key=="S030" and re.fullmatch("共同问题[一二三]",name):return ("text",),"副题带字色"
    if key=="S030" and name in ("左对象名","右对象名"):return ("text",),"题带字色"
    if name in ("章号","章序"):
        return ("text",), "标题色" if key in ("S015","S023") else "题带字色"
    if key in ("S015","S023") and name=="分隔线":return ("line","fill"),"题带色"
    if key in ("S003","S004","S005") and name=="页眉线":
        return ("line","fill"), "反白色" if key=="S005" else "题带色"
    if key in ("S024","S032") and name=="照片蒙层":return ("fill",),"蒙层色"
    if key in ("S029","S030"):
        if name=="项目简称":return ("text",),"强调色"
        if name=="右齐章题":return ("text",),"标题色"
    if key in ("S038","S039"):
        if name in ("侧栏当前章底板","通栏页脚"):return ("fill",),"题带色"
        if name=="标题底线":return ("fill","line"),"题带色"
    if (key=="S022" and name=="右分题") or (key=="S009" and re.fullmatch(r"分支题条\d+",name)):
        return ("text",),"副题带字色"
    labels={
        "S011":r"(图题|分层题字)\d+", "S012":r"(对象名称|现场图注)\d+",
        "S014":r"分组图题\d+", "S016":r"(栏名|[左中右][上下]注)\d+",
        "S018":r"图题\d+", "S021":r"[上下]行图题\d+", "S022":r"左分题|[左右]图题\d+",
        "S027":"[左右]现场图题", "S028":"[左右][上下]图内题带|框左竖签",
        "S034":"(原型|验证)框骑签", "S036":"横幅标题", "S037":"横幅标题",
        "S038":"当前章", "S039":"当前章"
    }
    if key in labels and re.fullmatch(labels[key], name):
        return ("text",),"题带字色"


def main():
    if hasattr(sys.stdout,"reconfigure"):
        sys.stdout.reconfigure(encoding="utf8")
    ap=argparse.ArgumentParser(description=__doc__)
    sub=ap.add_subparsers(dest="action",required=True)
    sub.add_parser("list")
    sub.add_parser("show").add_argument("id")
    sub.add_parser("tokens").add_argument("--out",type=Path)
    apply=sub.add_parser("apply")
    for arg in ("plan","draft","deck"):apply.add_argument(arg,type=Path)
    args=ap.parse_args()
    try:
        if args.action=="list":
            for k,t in catalog().items():print(k,t["name"],"·",t["usage"])
        elif args.action=="show":
            item=catalog()[args.id]
            print(item["name"],item["source"],item["usage"])
            for k in ROLES:print(k,item["colors"][k],item["origin"][k])
        elif args.action=="tokens":
            data=json.dumps(tokens(),ensure_ascii=False,indent=2)
            if args.out:args.out.write_text(data+"\n","utf8")
            else:print(data)
        else:
            need(args.plan.resolve()!=sidecar(args.deck).resolve(),"配色输出与计划同名")
            obj=convert(load(args.plan),args.draft,args.deck)
            print(obj["palette"],sum(map(len,obj['parts'].values())),"处角色已解析。请保留同名 .palette.json 供核验。")
    except (OSError,KeyError,ValueError,TypeError,ET.ParseError,zipfile.BadZipFile) as exc:
        ap.error(str(exc))


if __name__=="__main__":
    main()
