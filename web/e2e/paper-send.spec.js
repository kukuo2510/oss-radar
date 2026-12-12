// 論文卡片：看簡介、送去翻譯。
import { feedItem, readingItem } from "./support/data";
import { expect, test } from "./support/test";

const paper = feedItem({ source: "arxiv", source_id: "2601.00001", url: "https://arxiv.org/abs/2601.00001" });

test("精簡清單的論文也有簡介，按了送去翻譯", async ({ page, api }) => {
  api.db.items = [paper];
  api.db.trending = [];
  api.on("GET", /^\/items$/, () => ({ json: [paper] }));
  api.db.reading = [];
  await page.goto("/");

  const card = page.getByRole("article").filter({ hasText: "2601.00001" }).first();
  await expect(card).toContainText("虛構的項目說明。");
  await card.getByRole("button", { name: "送去翻譯" }).click();
  await expect(card.getByRole("button", { name: "已在深讀" })).toBeDisabled();
  expect(api.count("POST", "/reading")).toBe(1);
});

test("已經在深讀清單裡的不能重複送", async ({ page, api }) => {
  api.on("GET", /^\/items$/, () => ({ json: [paper] }));
  api.db.reading = [readingItem({ url: paper.url })];
  await page.goto("/");

  await expect(page.getByRole("button", { name: "已在深讀" }).first()).toBeDisabled();
});
