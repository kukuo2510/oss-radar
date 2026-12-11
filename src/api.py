"""FastAPI 層，把整條資料 pipeline 的結果包裝成 HTTP API 給前端（PWA）使用。

為什麼需要這一層：這個 App 是瀏覽器/手機端的用戶端，沒辦法像 report.py 那樣直接
打開本機的 SQLite 檔案讀資料。專案裡其他腳本（ingest_*、embed、classify、trend、
recommend）已經把「真正的工作」做完了，這個模組只是把它們的執行結果和資料庫查詢
包裝成一組 HTTP 端點，讓前端可以透過網路存取。
"""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api_admin import ADMIN_TOKEN, PIPELINE_STEPS, router as admin_router, run_step  # noqa: F401
from api_items import (  # noqa: F401
    InteractionIn,
    _search_model,
    create_interaction,
    get_search_model,
    hydrate,
    hydrate_many,
    item_detail,
    list_items,
    list_tags,
    recommendations,
    router as items_router,
    search,
    trending,
)
from api_reading import (  # noqa: F401
    MAX_PENDING_READING,
    WORKER_ONLINE_SECONDS,
    ReadingIn,
    ReadingPatch,
    add_reading,
    normalize_reading_url,
    reading_detail,
    reading_list,
    reading_worker_status,
    remove_reading,
    retry_reading,
    router as reading_router,
    update_reading,
)
from api_topics import router as topics_router
from db import init_db

app = FastAPI(title="OSS Radar API")

# ALLOWED_ORIGINS 是逗號分隔的網域清單，例如 "https://oss-radar.vercel.app"。
# 預設值是 "*"，用於本機開發階段——這時候 PWA 真正上線的網域根本還不存在，
# 所以先全部放行，等正式部署再透過環境變數收斂成白名單。
_allowed_origins_env = os.environ.get("ALLOWED_ORIGINS", "*")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if _allowed_origins_env == "*" else _allowed_origins_env.split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup() -> None:
    """API 啟動時先確保資料庫與資料表存在，避免第一個請求就因為資料表不存在而炸掉。"""
    init_db()


# 路由註冊順序必須固定：/reading/worker 要在 /reading/{item_id} 之前（api_reading 內已照此排列）。
app.include_router(items_router)
app.include_router(reading_router)
app.include_router(admin_router)
# /topics/presets 要在 /topics/{topic_id} 的路由之前（api_topics 內已照此排列）。
app.include_router(topics_router)
