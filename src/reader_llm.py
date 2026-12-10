"""深讀翻譯共用：呼叫 LLM（chat）、區塊雜湊、簡轉繁（OpenCC＋台灣用語修正）。

模型名稱以 deepseek 開頭走 DeepSeek API（金鑰讀 DEEPSEEK_API_KEY），其他一律走本機 Ollama。
"""

import hashlib
import json
import os
import re
import time
from pathlib import Path

import opencc
import requests
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434")
DEFAULT_MODEL = os.environ.get("READER_MODEL", "qwen2.5:14b")
_TO_TAIWAN = opencc.OpenCC("s2twp")
DEEPSEEK_URL = "https://api.deepseek.com/chat/completions"
# 本次執行累計的 DeepSeek 用量（比較腳本拿來估費用）。
USAGE = {"calls": 0, "cache_hit": 0, "cache_miss": 0, "output": 0}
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
    "許可權": "權限",  # OpenCC s2twp 自己轉出來的（权限 → 許可權），台灣說「權限」
    "超時": "逾時",
    "流水線": "管線",
    # 不要加「質量→品質」：物理的 mass 在台灣也叫質量，實測會把「動作有質量」改壞成「有品質」。
}
# 以下兩段只加給 DeepSeek：它的術語表傾向把每個詞都翻成中文，讀起來像硬翻。
# qwen 的提示詞不動，避免沒測過的改動影響排程中的翻譯站。
DEEPSEEK_STYLE = """
7. 照台灣工程師寫技術文章的習慣：句子依中文語序重組，不要逐字硬翻，不用文謅謅的書面語。
8. 角色名稱（orchestrator、subagent、critic 這類）、API 參數與設定值（effort、low、medium、high 這類）保留英文。
9. 不要寫「並行」「記錄在案」，改寫「平行」「官方文件記載」。"""
DEEPSEEK_GLOSSARY_HINT = """
另外：角色名稱（orchestrator、subagent、critic、specialist 這類）、API 參數與設定值（effort、low、medium、high 這類）、
以及台灣工程師平常直接講英文的詞，keep_english 一律填 true；拿不準就保留英文。
"""
# GitHub Actions 的執行紀錄在公開 repo 是任何人都看得到的：這時紀錄不能出現文章網址、標題和內容。
PUBLIC_LOG = os.environ.get("GITHUB_ACTIONS") == "true"
CJK_RE = re.compile(r"[一-鿿]")

def _hash(block: dict) -> str:
    raw = json.dumps([block.get("text"), block.get("items")], ensure_ascii=False)
    return hashlib.sha1(raw.encode("utf-8")).hexdigest()[:12]

def _chat_deepseek(model: str, messages: list[dict], json_mode: bool, max_tokens: int) -> str:
    key = os.environ.get("DEEPSEEK_API_KEY")
    if not key:
        raise RuntimeError("DEEPSEEK_API_KEY 沒有設定：請放在專案根目錄的 .env。")
    body = {
        "model": model,
        "messages": messages,
        "temperature": 0.2,
        "max_tokens": max_tokens,
        # 預設會開思考模式：翻譯用不到，而且思考的 token 也要算錢。
        "thinking": {"type": "disabled"},
    }
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    for attempt in range(3):
        resp = requests.post(DEEPSEEK_URL, json=body, headers={"Authorization": f"Bearer {key}"}, timeout=600)
        if resp.status_code != 429 and resp.status_code < 500:
            break
        if attempt < 2:
            time.sleep(5 * (attempt + 1))
    resp.raise_for_status()
    data = resp.json()
    usage = data.get("usage", {})
    USAGE["calls"] += 1
    USAGE["cache_hit"] += usage.get("prompt_cache_hit_tokens", 0)
    USAGE["cache_miss"] += usage.get("prompt_cache_miss_tokens", 0)
    USAGE["output"] += usage.get("completion_tokens", 0)
    return data["choices"][0]["message"]["content"] or ""


def chat(model: str, messages: list[dict], json_mode: bool = False, num_predict: int = 2048) -> str:
    if model.startswith("deepseek"):
        return _chat_deepseek(model, messages, json_mode, num_predict)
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
