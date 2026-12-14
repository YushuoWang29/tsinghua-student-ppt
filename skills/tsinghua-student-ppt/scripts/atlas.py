"""Browse written designs. Only the embedded, reviewed text is available by default."""
from hashlib import sha256
import argparse
import json
from pathlib import Path
import re
import sys

sys.dont_write_bytecode = True
BASE = Path(__file__).resolve().parents[1] / "references" / "library" / "designs.json"
FIELDS = {"title", "group", "job", "fit", "contrast", "body"}
SCALE = ("16:9 画布，左上为原点。位置以 1600×900 放映画面描述，四元组为左、上、宽、高。"
         "可见字高按渲染核对。使用 960×540 pt 时几何坐标乘 0.6，字高与字号另做样字校准。")


def read(file):
    obj = json.loads(file.read_text("utf-8-sig"))
    if not isinstance(obj, dict) or not obj:
        raise ValueError("设计库格式错误")
    for key, card in obj.items():
        if not re.fullmatch("S[0-9]{3}", key) or not isinstance(card, dict):
            raise ValueError("设计编号无效")
        if set(card) != FIELDS or not all(isinstance(v, str) and v.strip() for v in card.values()):
            raise ValueError("说明字段不完整 " + key)
    return obj


def digest(cards):
    return sha256(json.dumps(cards, ensure_ascii=False, sort_keys=True,
                             separators=(",", ":")).encode("utf8")).hexdigest()


def locks(cards):
    f = BASE.with_name("locks.json")
    if not f.is_file():
        return {}
    data = json.loads(f.read_text("utf-8-sig"))
    return data["pages"] if data["library"] == digest(cards) else {}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("action", choices=["list", "compare", "show"])
    ap.add_argument("ids", nargs="*", help="list 可指定类别，其他操作给出完整编号")
    ap.add_argument("--study", type=Path, help="另读明确指定的研究用纯文字库，全部作为试作")
    ap.add_argument("--reverse", action="store_true", help="倒序列目录以便复核")
    args = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    try:
        cards = read(args.study or BASE)
    except (ValueError, OSError) as e:
        ap.error(str(e))
    ids = args.ids
    if args.action == "list":
        keys = [i for i, d in cards.items() if not ids or d["group"] in ids]
        if not keys:
            ap.error("没有匹配类别")
        if args.reverse:
            keys.reverse()
    else:
        if not ids or any(i not in cards for i in ids):
            ap.error("请指定本库中存在的设计编号")
        keys = ids
    rules = locks(cards)
    print("严格库内制作" if rules else "只读研究库 · 缺少对应实测约束，不能制片")
    if args.action == "show":
        print(SCALE)
    if rules and args.action=="show":
        from palette import required_role
    for i in keys:
        row = cards[i]
        print(f"{i}  {row['group']} / {row['title']}    {row['job']}")
        if args.action != "list":
            print("适配    " + row["fit"])
            print("辨别    " + row["contrast"])
        if args.action == "show":
            print(row["body"])
        if i in rules and args.action != "list":
            print("必保    " + rules[i]["must"])
            if args.action == "show":
                print("实测对象优先于概略描述。名称、类型、左、上、宽、高，1600×900")
                for item in rules[i]["anchors"]:
                    paint=required_role(i,item[0])
                    print(*item, ("绑定「"+paint[1]+"」") if paint else "")
        if args.action != "list":
            print()


if __name__ == "__main__":
    main()
