import { expect, test as base } from "@playwright/test";
import { PREFIX } from "./data";
import { MockApi } from "./mockApi";

// 每個測試自動套用：假 API、擋掉所有對外連線、結束時確認沒有漏網的請求。
export const test = base.extend({
  api: [
    async ({ context, baseURL }, use) => {
      const api = new MockApi();
      const origin = new URL(baseURL).origin;

      // 只用一支分派函式，避免多條 glob 之間的優先順序互相蓋掉。
      await context.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
          if (url.pathname.startsWith(`${PREFIX}/`)) return api.handle(route);
          return route.continue();
        }
        // 網頁字型回空內容就好；其他任何對外請求（包含預設的 127.0.0.1:8000）都算失敗。
        if (url.hostname === "fonts.googleapis.com") return route.fulfill({ contentType: "text/css", body: "" });
        api.unexpected.push(`${route.request().method()} ${url.href}`);
        return route.abort();
      });

      await use(api);
      expect(api.unexpected, "有沒被攔到假資料的請求").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
