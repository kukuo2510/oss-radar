"""深讀翻譯共用：呼叫本機 Ollama（chat）、區塊雜湊、簡轉繁（OpenCC＋台灣用語修正）。"""

import hashlib
import json
import os
import re

import opencc
import requests

OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434")
DEFAULT_MODEL = os.environ.get("READER_MODEL", "qwen2.5:14b")
_TO_TAIWAN = opencc.OpenCC("s2twp")
# OpenCC 的 s2twp 只處理常見的簡繁與兩岸詞彙，實測還會漏掉一些中國用語，或把「扩展」轉成
# 生硬的「擴充套件」。這張表在 OpenCC 之後再修一次（左邊出現就換成右邊）。
TAIWAN_FIXES = {
    "漸變": "漸層",
    "居中": "置中",
    "擴充套件": "擴充",
    "運行": "執行",
    "菜單": "選單",
    "信息": "資訊",
    "默認": "預設",
    "優化": "最佳化",
    "通過": "透過",
    "反饋": "回饋",
    "流水線": "管線",
    # 不要加「質量→品質」：物理的 mass 在台灣也叫質量，實測會把「動作有質量」改壞成「有品質」。
}
CJK_RE = re.compile(r"[一-鿿]")

def _hash(block: dict) -> str:
    raw = json.dumps([block.get("text"), block.get("items")], ensure_ascii=False)
    return hashlib.sha1(raw.encode("utf-8")).hexdigest()[:12]

def chat(model: str, messages: list[dict], json_mode: bool = False, num_predict: int = 2048) -> str:
    body = {
        "model": model,
        "messages": messages,
        "stream": False,
        "options": {"temperature": 0.2, "num_ctx": 8192, "num_predict": num_predict},
    }
    if json_mode:
        body["format"] = "json"
    resp = requests.post(f"{OLLAMA_URL}/api/chat", json=body, timeout=600)
    resp.raise_for_status()
    return resp.json()["message"]["content"]

def to_taiwan(text: str) -> str:
    # OpenCC s2twp 會把「文件／文档」都轉成台灣的「檔案」（簡體的文件＝file），但模型在這些文章裡
    # 幾乎都是指 documentation。先換成佔位符避開轉換，轉完再還原成「文件」。
    for word in ("文档", "文檔", "文件"):
        text = text.replace(word, "")
    text = _TO_TAIWAN.convert(text).replace("", "文件")
    for wrong, right in TAIWAN_FIXES.items():
        text = text.replace(wrong, right)
    return text
