"""用另一個模型重翻同一篇文章，產生盲測對照表，人工抽樣比正確率。

基準是已經存在的 <文件>.zh.json（不會被改寫）；新譯文存成 <文件>.zh.<模型>.json。

用法（在 src/ 底下）：
    python compare_translation.py ../data/reader/<文件>.json --model deepseek-flash
"""

import argparse
import json
import random
import sys
from pathlib import Path

import reader_llm
import reader_translate

# 每百萬 token 美元（離峰；尖峰兩倍）：快取命中、未命中、輸出。價目表 2026-12-11 查的。
OFF_PEAK_PRICE = {"deepseek-flash": (0.003, 0.15, 0.6), "deepseek-v4-pro": (0.022, 0.66, 1.98)}


def _text(block: dict | None) -> str:
    if not block or block.get("status") != "ok":
        return "（沒翻成，保留原文）"
    return block.get("text") or "\n".join(block.get("items", []))


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("doc", type=Path)
    ap.add_argument("--model", default="deepseek-flash")
    ap.add_argument("--sample", type=int, default=15)
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--preference", action="store_true", help="改成每段只選哪邊用詞比較好")
    args = ap.parse_args()

    doc = json.loads(args.doc.read_text(encoding="utf-8"))
    base = json.loads(args.doc.with_name(args.doc.stem + ".zh.json").read_text(encoding="utf-8"))
    out_path = args.doc.with_name(f"{args.doc.stem}.zh.{args.model.replace(':', '-')}.json")
    prev = json.loads(out_path.read_text(encoding="utf-8")) if out_path.exists() else {}

    def save(result, done=None, total=None):
        out_path.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")

    new = reader_translate.translate(doc, args.model, prev, on_progress=save, name=args.doc.name)
    save(new)

    pool = [b for b in doc["blocks"] if b["translate"] and b["type"] in {"paragraph", "quote", "list"}]
    rng = random.Random(args.seed)
    picked = sorted(rng.sample(pool, min(args.sample, len(pool))), key=pool.index)
    sheet = [f"# 盲測對照：{doc.get('title')}", "", "每段在「甲」「乙」後面填 ✓（意思正確）或 ✗，填完才看 key 檔。", ""]
    if args.preference:
        sheet[2] = "每段看哪邊比較像台灣人寫的技術文章，在「評」填 甲、乙 或 平；填完才看 key 檔。"
    key = {}
    for i, b in enumerate(picked, 1):
        pair = [(base["model"], _text(base["blocks"].get(b["id"]))), (args.model, _text(new["blocks"].get(b["id"])))]
        rng.shuffle(pair)
        key[str(i)] = {"甲": pair[0][0], "乙": pair[1][0], "block": b["id"]}
        mark = "" if args.preference else " [ ]"
        sheet += [f"## {i}. {b['id']}", "", b.get("text") or "\n".join(b.get("items", [])), "",
                  f"**甲**{mark}：{pair[0][1]}", "", f"**乙**{mark}：{pair[1][1]}", ""]
        if args.preference:
            sheet += ["評 [ ]", ""]
    sheet_path = args.doc.with_name(args.doc.stem + ".compare.md")
    sheet_path.write_text("\n".join(sheet), encoding="utf-8")
    args.doc.with_name(args.doc.stem + ".compare.key.json").write_text(
        json.dumps(key, ensure_ascii=False, indent=1), encoding="utf-8")

    print(f"\n統計：{json.dumps(new['stats'], ensure_ascii=False)}")
    u = reader_llm.USAGE
    if args.model in OFF_PEAK_PRICE and u["calls"]:
        hit, miss, out = OFF_PEAK_PRICE[args.model]
        cost = (u["cache_hit"] * hit + u["cache_miss"] * miss + u["output"] * out) / 1e6
        print(f"用量：{json.dumps(u)}；費用約 US${cost:.4f}（離峰）～{cost * 2:.4f}（尖峰）")
    print(f"對照表：{sheet_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
