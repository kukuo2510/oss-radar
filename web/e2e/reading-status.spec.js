import { card, nav } from "./support/actions";
import { readingItem } from "./support/data";
import { expect, test } from "./support/test";

async function openDeepRead(page) {
  await page.goto("/");
  await nav(page, "深讀").click();
}

test("翻譯站在線卡顯示模型", async ({ page, api }) => {
  api.db.worker = { online: true, last_seen: new Date().toISOString(), model: "fake-model" };
  await openDeepRead(page);
  await expect(page.getByText("翻譯站在線")).toBeVisible();
  await expect(page.getByText(/fake-model.*回報/)).toBeVisible();
  await expect(page.getByText("翻譯站離線")).toBeHidden();
});

test("翻譯站離線卡", async ({ page, api }) => {
  api.db.worker = { online: false, last_seen: null, model: null };
  await openDeepRead(page);
  await expect(page.getByText("翻譯站離線")).toBeVisible();
  await expect(page.getByText("還沒有回報過，雲端翻譯站每小時執行一次")).toBeVisible();
  await expect(page.getByText("翻譯站在線")).toBeHidden();
});

test("處理中的文章顯示狀態文字（含 N/M 段）", async ({ page, api }) => {
  api.db.reading = [
    readingItem({ id: 1, status: "queued", title_zh: "假的排隊文章" }),
    readingItem({ id: 2, status: "fetching", title_zh: "假的抓取文章" }),
    readingItem({ id: 3, status: "translating", title_zh: "假的翻譯文章", progress_done: 3, progress_total: 12 }),
  ];
  await openDeepRead(page);
  await page.getByRole("tab", { name: /處理中/ }).click();

  await expect(card(page, "假的排隊文章")).toContainText("排隊中 · 等翻譯站處理");
  await expect(card(page, "假的抓取文章")).toContainText("抓取全文中…");
  await expect(card(page, "假的翻譯文章")).toContainText("翻譯中 · 3 / 12 段");
});
