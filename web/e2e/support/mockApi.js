import { PREFIX, feedItem, readingDetail, readingItem } from "./data";

const ok = (json) => ({ json });

// 假後端：所有 API 呼叫（見 src/api.js）都由這裡回應。
// 每個測試可以改 db 的內容，或用 on() 換掉某一條路由的回應。
export class MockApi {
  constructor() {
    this.calls = []; // 收到的請求 { method, path, query, body, at }
    this.unexpected = []; // 沒有對應假資料的請求：只要有一筆，測試就失敗
    this.overrides = [];
    this.db = {
      recommendations: [
        feedItem({ source: "github", source_id: "fake/repo-one" }),
        feedItem({ source: "github", source_id: "fake/repo-two" }),
      ],
      items: [feedItem({ source: "arxiv", source_id: "0000.00001", title: "虛構的最新論文" })],
      trending: [],
      tags: [{ tag: "假標籤", count: 1 }],
      reading: [readingItem()],
      details: { 1: readingDetail() },
      worker: { online: true, last_seen: null, model: "fake-model" },
      topics: [],
      presets: [{ label: "機器人", query: "robotics" }],
      topicItems: {},
    };
  }

  // 覆寫路由：pattern 比對「去掉前綴的路徑」，handler 回傳 { status?, json }。
  on(method, pattern, handler) {
    this.overrides.unshift([method, pattern, handler]);
  }

  find(method, path) {
    return this.calls.filter((c) => c.method === method && c.path === path);
  }

  count(method, path) {
    return this.find(method, path).length;
  }

  routes() {
    const db = this.db;
    return [
      ["GET", /^\/recommendations$/, () => ok(db.recommendations)],
      ["GET", /^\/trending$/, () => ok(db.trending)],
      ["GET", /^\/tags$/, () => ok(db.tags)],
      ["GET", /^\/items$/, () => ok(db.items)],
      ["GET", /^\/search$/, () => ok(db.items)],
      ["POST", /^\/interactions$/, () => ok({ ok: true })],
      ["GET", /^\/reading$/, () => ok(db.reading)],
      ["POST", /^\/reading$/, () => ok(readingItem({ id: 99, status: "queued" }))],
      ["GET", /^\/reading\/worker$/, () => ok(db.worker)],
      ["GET", /^\/reading\/(\d+)$/, (_call, id) => ok(db.details[id])],
      ["PATCH", /^\/reading\/(\d+)$/, () => ok({ ok: true })],
      [
        "POST",
        /^\/reading\/(\d+)\/retry$/,
        (_call, id) => {
          db.reading = db.reading.map((r) => (r.id === Number(id) ? { ...r, status: "queued", error: null } : r));
          return ok({ ok: true });
        },
      ],
      [
        "POST",
        /^\/reading\/(\d+)\/archive$/,
        (call, id) => {
          const archived_at = call.body.archived ? "2026-01-02T00:00:00Z" : null;
          db.reading = db.reading.map((r) => (r.id === Number(id) ? { ...r, archived_at } : r));
          return ok({ ok: true });
        },
      ],
      [
        "DELETE",
        /^\/reading\/(\d+)$/,
        (_call, id) => {
          db.reading = db.reading.filter((r) => r.id !== Number(id));
          return ok({ ok: true });
        },
      ],
      ["GET", /^\/topics$/, () => ok(db.topics)],
      ["GET", /^\/topics\/presets$/, () => ok(db.presets)],
      ["GET", /^\/topics\/(\d+)\/items$/, (_call, id) => ok(db.topicItems[id] ?? [])],
    ];
  }

  async handle(route) {
    const request = route.request();
    const url = new URL(request.url());
    const call = {
      method: request.method(),
      path: url.pathname.slice(PREFIX.length),
      query: Object.fromEntries(url.searchParams),
      body: request.postDataJSON(),
      at: Date.now(),
    };
    this.calls.push(call);

    for (const [method, pattern, handler] of [...this.overrides, ...this.routes()]) {
      const match = method === call.method && call.path.match(pattern);
      if (!match) continue;
      const { status = 200, json } = handler(call, ...match.slice(1));
      return route.fulfill({ status, json });
    }
    this.unexpected.push(`${call.method} ${call.path}`);
    return route.fulfill({ status: 500, json: { detail: "測試沒有為這個請求準備假資料" } });
  }
}
