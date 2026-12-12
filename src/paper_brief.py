"""替 arXiv 論文寫中文簡介，存在 items.description_zh，讓使用者在卡片上看完再決定要不要送翻譯。

由 reader_worker.py 在處理完深讀佇列後呼叫。只處理最新的與目前推薦到的論文，每次有上限。
寫出來的東西沒通過檢查就不存，下次再試，前端在那之前顯示英文摘要。
"""

from db import papers_missing_brief, save_paper_brief
from reader_llm import CJK_RE, PUBLIC_LOG, chat
from recommend import recommend

LATEST = 40  # 依發表時間往回看幾篇
PER_RUN = 40  # 一次最多寫幾篇
MAX_CHARS = 400  # 夾很多英文術語時常寫到 300 字上下

SYSTEM_PROMPT = """你替台灣的工程師寫論文簡介，讓對方決定要不要花時間讀全文。
只根據給你的標題和英文摘要，用 2 到 3 句繁體中文（台灣用語）說明：這篇要解決什麼問題、做法是什麼、結果如何。
規則：
1. 不要編造摘要裡沒有的內容或數字。
2. 模型名稱、方法名稱和常見術語保留英文。
3. 不要用 LaTeX、$ 符號或 markdown。
4. 直接寫內容，不要用「本文」以外的開場白，不要超過 150 個中文字。"""


def write_brief(model: str, title: str, abstract: str) -> str | None:
    """回傳通過檢查的中文簡介。沒有中文、太長或帶 LaTeX 就回傳 None。"""
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": f"標題：{title}\n\n摘要：{abstract}"},
    ]
    # 刻意不過 to_taiwan：模型本來就寫台灣繁體，再轉一次反而改壞（「只靠」變「隻靠」、「通過標準」變「透過標準」）。
    text = chat(model, messages, num_predict=400).strip()
    if not CJK_RE.search(text) or len(text) > MAX_CHARS or "$" in text or "\\" in text:
        return None
    return text


def main(model: str) -> None:
    picked = [r["source_id"] for r in recommend(top_n=20) if r["source"] == "arxiv"]
    papers = papers_missing_brief(picked, LATEST, PER_RUN)
    done = 0
    for paper in papers:
        brief = write_brief(model, paper["title"], paper["description"])
        if brief:
            save_paper_brief(paper["source_id"], brief)
            done += 1
            if not PUBLIC_LOG:
                print(f"  {paper['title'][:50]}")
    print(f"中文簡介：寫好 {done}／{len(papers)} 篇", flush=True)
