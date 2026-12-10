"""深讀翻譯：術語表（讓模型先挑出需要統一譯法的詞，之後每段只帶有出現的術語）。"""

import json
import re

from reader_llm import DEEPSEEK_GLOSSARY_HINT, chat, to_taiwan

GLOSSARY_PROMPT = """以下是一篇英文技術文章的節錄。請挑出文中反覆出現、翻譯時需要統一譯法的技術詞彙，最多 25 個。
- 一般技術概念給出繁體中文（台灣用語）譯名。
- 產品、模型、框架、工具、公司名稱，或業界習慣直接用英文的詞（例如 prompt、token、agent 若通用），標示保留英文。
只輸出 JSON，格式：{"terms": [{"en": "英文詞", "zh": "中文譯名", "keep_english": false}]}

文章節錄：
"""

def build_glossary(doc: dict, model: str) -> list[dict]:
    parts = [doc.get("title", "")]
    parts += [b["text"] for b in doc["blocks"] if b["type"] == "heading"]
    budget = 6000
    for b in doc["blocks"]:
        if b["type"] == "paragraph" and budget > 0:
            parts.append(b["text"][:budget])
            budget -= len(b["text"])
    # 本機模型偶爾不照格式（例如 terms 變成字串清單），格式不對就再問一次，兩次都不行就不用術語表。
    terms = []
    hint = DEEPSEEK_GLOSSARY_HINT if model.startswith("deepseek") else ""
    prompt = GLOSSARY_PROMPT + "\n".join(parts) + hint
    for _ in range(2):
        raw = chat(model, [{"role": "user", "content": prompt}], json_mode=True)
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError:
            continue
        terms = [t for t in (parsed.get("terms", []) if isinstance(parsed, dict) else []) if isinstance(t, dict)]
        if terms:
            break
    glossary, seen = [], set()
    for t in terms:
        en = str(t.get("en", "")).strip()
        if not en or en.lower() in seen:
            continue
        seen.add(en.lower())
        keep = bool(t.get("keep_english"))
        zh = en if keep else to_taiwan(str(t.get("zh", "")).strip()) or en
        glossary.append({"en": en, "zh": zh, "keep_english": keep or zh == en})
    return glossary[:30]

def _terms_in(text: str, glossary: list[dict]) -> list[dict]:
    low = text.lower()
    # 允許複數形（frame → frames），不然術語表對不到。
    return [t for t in glossary if re.search(r"(?<!\w)" + re.escape(t["en"].lower()) + r"(?:s|es)?(?!\w)", low)]
