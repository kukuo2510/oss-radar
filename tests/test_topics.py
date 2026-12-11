"""訂閱領域的離線測試：資料庫與抓取來源全部換成假的，不連任何服務。

用法：在 src/ 底下執行 python ../tests/test_topics.py
"""

import contextlib
import io
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

SRC = Path.cwd()
assert "DATABASE_URL" not in os.environ, "DATABASE_URL 不可設定"
assert not (SRC.parent / ".env").exists(), "專案根目錄不可有 .env"
sys.path.insert(0, str(SRC))

from fastapi.testclient import TestClient  # noqa: E402

import api  # noqa: E402
import api_items  # noqa: E402
import api_topics  # noqa: E402
import ingest_topics  # noqa: E402

# ---------------------------------------------------------------- 假資料庫
topics, items, links, snapshots = {}, {}, {}, []


def _now():
    return datetime.now(timezone.utc).isoformat()


def get_topic(topic_id):
    if topic_id not in topics:
        return None
    return {**topics[topic_id], "item_count": len(links[topic_id])}


def list_topics():
    return [get_topic(i) for i in topics]


def find_topic_by_query(query):
    return next((t for t in list_topics() if t["query"].lower() == query.lower()), None)


def create_topic(label, query):
    topic_id = max(topics, default=0) + 1
    topics[topic_id] = {"id": topic_id, "label": label, "query": query, "created_at": _now(), "last_fetched_at": None}
    links[topic_id] = []
    return topic_id


def delete_topic(topic_id):
    links.pop(topic_id, None)
    return topics.pop(topic_id, None) is not None


def upsert_items(rows):
    new = [r for r in rows if (r["source"], r["source_id"]) not in items]
    items.update({(r["source"], r["source_id"]): dict(r) for r in new})
    return len(new)


def link_topic_items(topic_id, keys):
    links[topic_id] += [k for k in keys if k not in links[topic_id]]


def get_topic_items(topic_id, limit):
    return sorted((dict(items[k]) for k in links[topic_id]), key=lambda i: i["published_at"], reverse=True)[:limit]


for module in (api_topics, ingest_topics):
    for name, fake in list(globals().items()):
        if name in ("get_topic", "list_topics", "find_topic_by_query", "create_topic", "delete_topic",
                    "upsert_items", "link_topic_items", "get_topic_items") and hasattr(module, name):
            setattr(module, name, fake)
ingest_topics.record_snapshots = lambda rows: snapshots.extend(r["source"] for r in rows)
ingest_topics.touch_topic = lambda topic_id: topics[topic_id].update(last_fetched_at=_now())
ingest_topics.init_db = lambda: None
ingest_topics.time.sleep = lambda seconds: None
api_topics.get_tags_for_keys = lambda keys: {k: [{"tag": "T", "score": 1.0}] for k in keys}


def _no_model(*args, **kwargs):
    raise AssertionError("領域端點不可載入 embedding 模型")


api_items.load_model = _no_model

# ---------------------------------------------------------------- 假來源
calls = []
broken = set()


def fake_source(name, published):
    def search(terms, immediate):
        calls.append((name, terms, immediate))
        if name in broken:
            raise RuntimeError("https://secret.example/?q=secretword")
        return [{"source": name, "source_id": f"{name}-1", "title": "secretword title", "description": "",
                 "url": "https://secret.example", "author": "", "category": "", "metric": 1,
                 "published_at": published, "fetched_at": _now()}]
    return search


ingest_topics.SOURCES.update({
    "arxiv": fake_source("arxiv", "2026-01-01T00:00:00Z"),
    "github": fake_source("github", "2026-03-01T00:00:00Z"),
    "hackernews": fake_source("hackernews", "2026-02-01T00:00:00Z"),
})

client = TestClient(api.app)


def detail(response, status):
    assert response.status_code == status, (response.status_code, response.text)
    return response.json()["detail"]


def ok(response):
    assert response.status_code == 200, (response.status_code, response.text)
    return response.json()


def test_validation():
    assert detail(client.post("/topics", json={"query": "貓"}), 400) == "目前只支援英文關鍵字，或直接點上面的現成領域"
    for bad in ("a", "x" * 81, "!!!!", "AND OR"):
        detail(client.post("/topics", json={"query": bad}), 400)
    assert api_topics.normalize_query('  stars:>1 "RAG" (x) -fork NOT user:me ') == "stars 1 RAG x fork user me"
    for preset in ok(client.get("/topics/presets")):
        assert api_topics.normalize_query(preset["query"]) == preset["query"]
    assert topics == {} and calls == []


def test_hn_item_fallback():
    """沒有外部連結、沒有分數的投稿：網址改用 HN 討論頁，metric 補 0（快照欄位不可為空）。"""
    item = ingest_topics._hn_item({"objectID": "1", "title": "t", "url": None, "points": None,
                                   "story_text": "<p>a &amp; b</p>"}, "now")
    assert item["url"] == "https://news.ycombinator.com/item?id=1" and item["metric"] == 0
    assert item["description"] == "a & b" and item["source_id"] == "1"


def test_create_search_cooldown_delete():
    r = ok(client.post("/topics", json={"query": "Secretword Agents", "label": "代理"}))
    assert r["errors"] == [] and r["cooldown"] is False
    assert r["topic"]["label"] == "代理" and r["topic"]["item_count"] == 3 and r["topic"]["last_fetched_at"]
    assert [i["source"] for i in r["items"]] == ["github", "hackernews", "arxiv"]
    assert r["items"][0]["tags"] == [{"tag": "T", "score": 1.0}]
    assert sorted(snapshots) == ["github", "hackernews"]
    assert all(immediate for _, _, immediate in calls)

    calls.clear()
    again = ok(client.post("/topics", json={"query": "secretword agents"}))
    assert again["topic"]["id"] == r["topic"]["id"] and again["cooldown"] and calls == [] and len(again["items"]) == 3
    assert ok(client.post("/topics/1/search"))["cooldown"]

    topics[1]["last_fetched_at"] = (datetime.now(timezone.utc) - timedelta(minutes=11)).isoformat()
    broken.add("arxiv")
    partial = ok(client.post("/topics/1/search"))
    assert partial["errors"] == ["arxiv"] and not partial["cooldown"] and len(partial["items"]) == 3
    broken.clear()

    assert len(ok(client.get("/topics/1/items"))) == 3 and ok(client.get("/topics"))[0]["item_count"] == 3
    assert ok(client.delete("/topics/1")) == {"status": "ok"} and len(items) == 3
    for response in (client.delete("/topics/1"), client.get("/topics/1/items"), client.post("/topics/1/search")):
        detail(response, 404)


def test_all_sources_fail():
    broken.update(ingest_topics.SOURCES)
    r = ok(client.post("/topics", json={"query": "nothing works"}))
    assert r["errors"] == ["arxiv", "github", "hackernews"] and r["topic"]["last_fetched_at"] is None
    broken.clear()
    assert ok(client.post(f"/topics/{r['topic']['id']}/search"))["cooldown"] is False


def test_limits():
    api_topics._fetch_times.clear()
    topics.clear()
    links.clear()
    for n in range(20):
        ok(client.post("/topics", json={"query": f"topic {n}"}))
    assert "20" in detail(client.post("/topics", json={"query": "one more"}), 429)
    assert ok(client.post("/topics", json={"query": "topic 3"}))["cooldown"]
    for topic in topics.values():
        topic["last_fetched_at"] = None
    results = [ok(client.post(f"/topics/{i}/search"))["cooldown"] for i in range(1, 12)]
    assert results == [False] * 10 + [True]  # 前面建立用掉 20 次，每小時上限 30
    assert api_topics._in_flight == set()


def test_public_log():
    """每日流程在公開紀錄裡只能出現領域 id、筆數與來源名稱。"""
    topics.clear()
    links.clear()
    create_topic("secretword label", "secretword query")
    create_topic("secretword label 2", "secretword other")
    ingest_topics.PUBLIC_LOG = True
    broken.add("arxiv")
    calls.clear()
    out = io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        ingest_topics.main()
        real = ingest_topics.link_topic_items
        ingest_topics.link_topic_items = lambda *a: (_ for _ in ()).throw(RuntimeError("secretword"))
        try:
            ingest_topics.main()
        except SystemExit as e:
            assert e.code == 1
        else:
            raise AssertionError("領域寫入失敗時要回傳非 0")
        finally:
            ingest_topics.link_topic_items = real
    broken.clear()
    assert "secret" not in out.getvalue(), out.getvalue()
    assert "[topic 2] fetched 2" in out.getvalue() and "[topic 2] failed: RuntimeError" in out.getvalue()
    assert not any(immediate for _, _, immediate in calls)


if __name__ == "__main__":
    for name, test in list(globals().items()):
        if name.startswith("test_"):
            test()
            print(f"[ OK ] {name}")
    print("RESULT: ALL PASS")
