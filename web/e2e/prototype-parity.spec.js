// 原型要保留現有 App 的功能：逐項確認畫面上有、按了有反應。
import { nav } from "./support/actions";
import { expect, test } from "./support/test";

const panel = (page, name) => page.getByRole("region", { name, exact: true });
const overflowX = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

test.beforeEach(async ({ page }) => {
  await page.goto("/prototype.html");
  await expect(page.getByRole("button", { name: "加入深讀" }).first()).toBeVisible();
});

test("為你推薦可讚、可略過，熱門模型有列出", async ({ page }) => {
  const recs = panel(page, "為你推薦");
  await expect(recs.getByRole("article")).toHaveCount(3);
  const like = recs.getByRole("button", { name: "讚" }).first();
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await recs.getByRole("button", { name: "略過" }).first().click();
  await expect(recs.getByRole("article")).toHaveCount(2);
  await expect(panel(page, "熱門模型").getByRole("article")).toHaveCount(2);
  expect(await overflowX(page)).toBe(false);
});

test("深讀：狀態卡、失敗重試與移除、貼上網址", async ({ page }) => {
  await nav(page, "深讀").click();
  const list = panel(page, "深讀");
  await expect(list.getByText("翻譯站在線")).toBeVisible();
  await list.getByRole("radio", { name: /處理中/ }).click();
  await list.getByRole("button", { name: "重試" }).click();
  await expect(list.getByText("排隊中 · 等翻譯站處理")).toBeVisible();

  await list.getByRole("button", { name: "貼上網址" }).click();
  const input = list.getByRole("textbox", { name: "文章網址" });
  await input.fill("https://x.com/demo/status/1");
  await input.press("Enter");
  await expect(list.getByRole("alert")).toContainText("深讀只放論文");
  await input.fill("https://example.com/pasted");
  await input.press("Enter");
  await expect(list.getByRole("article")).toHaveCount(2);
  expect(await overflowX(page)).toBe(false);
});

test("深讀：失敗項目可移除", async ({ page }) => {
  await nav(page, "深讀").click();
  const list = panel(page, "深讀");
  await list.getByRole("radio", { name: /處理中/ }).click();
  await list.getByRole("button", { name: "移除" }).click();
  await expect(list.getByText("沒有處理中的論文")).toBeVisible();
});

test("閱讀模式切換、點段落展開原文、重點標籤", async ({ page }) => {
  await nav(page, "深讀").click();
  await panel(page, "深讀").getByRole("button", { name: /有限預算下的代理記憶/ }).click();
  const english = page.getByText("Long-running agents often forget");
  await expect(english).toHaveCount(0);
  await page.getByRole("button", { name: /長時間執行的代理程式/ }).click();
  await expect(english).toBeVisible();
  await page.getByRole("radio", { name: "對照" }).click();
  await expect(english).toBeVisible();
  await expect(page.getByText("重點：問題")).toBeVisible();
  await page.getByRole("radio", { name: "原文" }).click();
  await expect(page.getByRole("heading", { name: /Introduction/ })).toBeVisible();
});
