// 深讀清單的封存與刪除。
import { nav } from "./support/actions";
import { readingItem } from "./support/data";
import { expect, test } from "./support/test";

async function openList(page) {
  await page.goto("/");
  await nav(page, "深讀").click();
}

const tab = (page, name) => page.getByRole("tab", { name: new RegExp(name) });
const button = (page, name) => page.getByRole("button", { name });

test("封存後收到封存分頁，取消封存回到原本的分頁", async ({ page, api }) => {
  await openList(page);
  await expect(button(page, "刪除文章")).toHaveCount(0);

  await button(page, "封存文章").click();
  await expect(page.getByText("沒有待讀的文章")).toBeVisible();
  await expect(tab(page, "封存")).toContainText("1");
  expect(api.count("DELETE", "/reading/1")).toBe(0);

  await tab(page, "封存").click();
  await button(page, "取消封存").click();
  await expect(page.getByText("沒有封存的文章")).toBeVisible();
  await expect(tab(page, "待讀")).toContainText("1");
});

test("封存分頁裡才能刪除，取消確認就不刪", async ({ page, api }) => {
  api.db.reading = [readingItem({ archived_at: "2026-01-02T00:00:00Z" })];
  await openList(page);
  await tab(page, "封存").click();

  page.once("dialog", (d) => d.dismiss());
  await button(page, "刪除文章").click();
  await page.waitForTimeout(300);
  expect(api.count("DELETE", "/reading/1")).toBe(0);

  page.once("dialog", (d) => d.accept());
  await button(page, "刪除文章").click();
  await expect(page.getByText("沒有封存的文章")).toBeVisible();
  expect(api.count("DELETE", "/reading/1")).toBe(1);
});

test("後端還沒有封存欄位時，清單照常顯示並保留刪除", async ({ page, api }) => {
  const old = readingItem();
  delete old.archived_at;
  api.db.reading = [old];
  await openList(page);

  await expect(button(page, "刪除文章")).toHaveCount(1);
  await expect(button(page, "封存文章")).toHaveCount(0);
  await expect(tab(page, "封存")).toHaveCount(0);
});
