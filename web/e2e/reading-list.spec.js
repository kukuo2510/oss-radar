import { nav } from "./support/actions";
import { readingItem } from "./support/data";
import { expect, test } from "./support/test";

const translating = () => readingItem({ status: "translating", progress_done: 2, progress_total: 10 });

// 用假時鐘推進時間。開發模式的 StrictMode 會讓初次載入打兩次，所以只比較「增加幾次」。
async function openListWithClock(page, api, tabName) {
  await page.clock.install();
  await page.goto("/");
  await nav(page, "深讀").click();
  await page.getByRole("tab", { name: tabName }).click();
  await expect(page.getByRole("article")).toBeVisible();
  await page.waitForLoadState("networkidle");
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 1000);
  await page.waitForTimeout(200);
  return api.count("GET", "/reading");
}

// 推進假時鐘後，給非同步請求一點真實時間，再數次數（用在「不該增加」的情況）。
async function advance(page, ms) {
  await page.clock.runFor(ms);
  await page.waitForTimeout(200);
}

test("有項目處理中時每 15 秒輪詢，全部完成後停止", async ({ page, api }) => {
  api.db.reading = [translating()];
  const base = await openListWithClock(page, api, /處理中/);
  const count = () => api.count("GET", "/reading");

  await advance(page, 10_000);
  expect(count()).toBe(base);
  await advance(page, 5_000);
  await expect.poll(count).toBe(base + 1);
  await advance(page, 15_000);
  await expect.poll(count).toBe(base + 2);

  api.db.reading = [readingItem()];
  await advance(page, 15_000);
  await expect.poll(count).toBe(base + 3);
  await expect(page.getByText("沒有處理中的文章")).toBeVisible();
  await advance(page, 60_000);
  expect(count()).toBe(base + 3);
});

test("只有完成與失敗的項目時不輪詢", async ({ page, api }) => {
  api.db.reading = [readingItem(), readingItem({ id: 2, status: "failed", error: "假的錯誤" })];
  const base = await openListWithClock(page, api, /待讀/);
  await advance(page, 60_000);
  expect(api.count("GET", "/reading")).toBe(base);
});

async function openFailed(page, api) {
  api.db.reading = [readingItem({ status: "failed", error: "假的錯誤訊息" })];
  await page.goto("/");
  await nav(page, "深讀").click();
  await page.getByRole("tab", { name: /處理中/ }).click();
  await expect(page.getByText("假的錯誤訊息")).toBeVisible();
}

test("失敗項目可以重試", async ({ page, api }) => {
  await openFailed(page, api);
  await page.getByRole("button", { name: "重試" }).click();
  await expect(page.getByText("排隊中 · 等翻譯站處理")).toBeVisible();
  expect(api.count("POST", "/reading/1/retry")).toBe(1);
});

test("失敗項目可以移除", async ({ page, api }) => {
  await openFailed(page, api);
  await page.getByRole("button", { name: "移除" }).click();
  await expect(page.getByText("沒有處理中的文章")).toBeVisible();
  expect(api.count("DELETE", "/reading/1")).toBe(1);
});

test("貼上網址加入後切到處理中", async ({ page, api }) => {
  await page.goto("/");
  await nav(page, "深讀").click();
  await page.getByRole("button", { name: "貼上網址" }).click();
  await page.getByRole("textbox", { name: "文章網址" }).fill("https://example.com/pasted");
  await page.getByRole("button", { name: "加入", exact: true }).click();

  await expect(page.getByRole("tab", { name: /處理中/ })).toHaveAttribute("aria-selected", "true");
  expect(api.find("POST", "/reading").map((c) => c.body)).toEqual([{ url: "https://example.com/pasted" }]);
});
