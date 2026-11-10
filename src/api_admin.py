"""API：管理端點（由外部排程呼叫，一次跑一個 pipeline 步驟）。"""

import gc
import os
from typing import Optional

from fastapi import APIRouter, Header, HTTPException

import classify
import embed as embed_module
import ingest_arxiv
import ingest_github
import ingest_hf
import report_agent
import trend

router = APIRouter()

# 管理端點（/admin/run-step）用的驗證 token，從環境變數讀取；
# 沒設定的話就代表這個環境不允許透過 API 觸發 pipeline。
ADMIN_TOKEN = os.environ.get("ADMIN_TOKEN")

# 管理端點可以觸發的 pipeline 步驟對照表：
# key 是 API 路徑裡的 step 名稱，value 是實際要呼叫的函式。
PIPELINE_STEPS = {
    "arxiv": ingest_arxiv.main,
    "github": ingest_github.main,
    "huggingface": ingest_hf.main,
    "embed": embed_module.main,
    "classify": classify.main,
    "trend": trend.main,
    "narrate": report_agent.main,
}


@router.post("/admin/run-step/{step}")
def run_step(step: str, x_admin_token: Optional[str] = Header(default=None)):
    """執行單一個 pipeline 步驟並回傳結果。

    為什麼一次只跑一個步驟：免費方案的主機（Render 等）通常沒有內建排程（cron）功能，
    目前的作法是改用外部免費排程器（一個 GitHub Actions workflow）每天呼叫這個端點一次、
    一次一個步驟，取代 scheduler.py 在本機用 APScheduler 常駐排程的做法。

    「一次一個步驟」是刻意的設計，不只是為了簡化邏輯：曾經在同一個請求裡把 6 個步驟
    全部串起來執行，結果把 512MB 記憶體的 Render 免費方案實例跑到 OOM——因為 embed 和
    classify 各自都會載入一份 embedding 模型，而同一個請求內，直譯器沒有機會在步驟之間
    釋放記憶體。拆成各自獨立的請求，可以把尖峰記憶體用量限制在單一步驟所需的範圍內，
    下面的 gc.collect() 則是額外提醒直譯器盡快釋放記憶體，讓下一個請求進來時環境是乾淨的。
    """
    if not ADMIN_TOKEN:
        raise HTTPException(503, "admin pipeline not configured (ADMIN_TOKEN unset)")
    if x_admin_token != ADMIN_TOKEN:
        raise HTTPException(401, "invalid admin token")
    if step not in PIPELINE_STEPS:
        raise HTTPException(404, f"unknown step {step!r}, expected one of {list(PIPELINE_STEPS)}")

    try:
        result = PIPELINE_STEPS[step]()
    except Exception as e:
        raise HTTPException(500, f"{step} failed: {e}")
    finally:
        gc.collect()

    response = {"step": step, "status": "ok"}
    if result is not None:  # 目前只有 embed 步驟會回傳這個：還有多少項目待處理
        response["remaining"] = result
    return response
