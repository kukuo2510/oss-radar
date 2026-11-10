"""連線管理：.env 載入、連線池、get_connection、init_db。整個專案只有這一個 _pool。"""

import atexit
import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from psycopg.rows import tuple_row
from psycopg_pool import ConnectionPool

from .schema import SCHEMA

# 本機開發時從專案根目錄的 .env 讀 DATABASE_URL（neon link 產生，已 gitignore）；
# 部署到 Render 時則由 Render Dashboard 設定同名環境變數，load_dotenv 不會覆蓋它。
load_dotenv(Path(__file__).resolve().parents[2] / ".env")


# 連線池：每次查詢都重新連線的話，光 TLS + 認證就要幾百毫秒，一頁要查幾十次（hydrate 對每個
# 項目各查一次），實測 /recommendations 從 SQLite 時期的瞬間變成 44 秒。所以改用連線池重用連線，
# 但 min_size=0 + max_idle=60：閒置 60 秒的連線會被關掉、一條都不留，Neon 才能在沒人用時休眠，
# 不會燒光免費方案每月的運算時數。
# DATABASE_URL 是 Neon 的 pooled endpoint（PgBouncer transaction mode），所以關掉 psycopg 的
# 自動 prepared statement（prepare_threshold=None），避免跨 PgBouncer 連線衝突。
_pool: ConnectionPool | None = None


def _reset(conn: psycopg.Connection) -> None:
    """連線歸還連線池時把 row_factory 還原成預設的 tuple：有些查詢會改成 dict_row，
    不還原的話下一個借到這條連線、用 tuple 拆解結果的函式會拿到 dict 而出錯。"""
    conn.row_factory = tuple_row


def _get_pool() -> ConnectionPool:
    global _pool
    if _pool is None:
        url = os.environ.get("DATABASE_URL")
        if not url:
            raise RuntimeError("DATABASE_URL 沒有設定：本機請在專案根目錄執行 neon link 產生 .env，部署環境請在 Render 設定環境變數。")
        _pool = ConnectionPool(
            url,
            min_size=0,
            max_size=4,
            max_idle=60,
            kwargs={"prepare_threshold": None, "connect_timeout": 15},
            reset=_reset,
            open=True,
        )
        atexit.register(_pool.close)
    return _pool


def get_connection():
    """從連線池借一條連線，搭配 with 使用：離開區塊時沒出錯就 commit、出錯就 rollback，再歸還連線池。"""
    return _get_pool().connection()


def init_db() -> None:
    """依 SCHEMA 建立所有資料表（已存在的表不會被動到），API 啟動、每支腳本執行前都會呼叫一次。"""
    with get_connection() as conn:
        for statement in SCHEMA.split(";"):
            if statement.strip():
                conn.execute(statement)
