import { nav } from "./support/actions";
import { feedItem, topic } from "./support/data";
import { expect, test } from "./support/test";

const item = feedItem({ source: "hackernews", source_id: "fake-hn-1", title: "虛構的領域文章" });
const searchResult = (over = {}) => ({ json: { topic: topic(), items: [item], errors: [], cooldown: false, ...over } });
const empty = "還沒有主題，從上面挑一個開始";

async function openTopics(page) {
  await page.goto("/");
  await nav(page, "探索").click();
  await page.getByRole("tab", { name: "我的領域" }).click();
}

test("新增與刪除我的領域", async ({ page, api }) => {
  api.on("POST", /^\/topics$/, () => searchResult());
  api.on("DELETE", /^\/topics\/1$/, () => ({ json: { ok: true } }));
  await openTopics(page);
  await expect(page.getByText(empty)).toBeVisible();

  // 輸入後按 Enter 送出（底部導覽也有一顆叫「搜尋」的按鈕，避免混淆）。
  const input = page.getByRole("textbox", { name: "主題的英文關鍵字" });
  await input.fill("fake topic");
  await input.press("Enter");
  await expect(page.getByRole("heading", { name: "假主題" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "虛構的領域文章" })).toBeVisible();
  expect(api.find("POST", "/topics").map((c) => c.body)).toEqual([{ query: "fake topic" }]);

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "刪除主題" }).click();
  await expect(page.getByText(empty)).toBeVisible();
  expect(api.count("DELETE", "/topics/1")).toBe(1);
});

test("取消刪除確認就不送請求", async ({ page, api }) => {
  api.db.topics = [topic()];
  await openTopics(page);
  await page.getByRole("button", { name: /假主題/ }).click();
  page.on("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "刪除主題" }).click();
  await expect(page.getByRole("heading", { name: "假主題" })).toBeVisible();
  expect(api.count("DELETE", "/topics/1")).toBe(0);
});

test("點預設主題新增", async ({ page, api }) => {
  api.on("POST", /^\/topics$/, () => searchResult({ topic: topic({ label: "機器人", query: "robotics" }) }));
  await openTopics(page);
  await page.getByRole("button", { name: "+ 機器人" }).click();
  await expect(page.getByRole("heading", { name: "機器人" })).toBeVisible();
  expect(api.find("POST", "/topics").map((c) => c.body)).toEqual([{ query: "robotics", label: "機器人" }]);
});

test("cooldown 回應照常顯示現有結果與說明", async ({ page, api }) => {
  api.db.topics = [topic()];
  api.db.topicItems = { 1: [item] };
  api.on("POST", /^\/topics\/1\/search$/, () => searchResult({ cooldown: true }));
  await openTopics(page);
  await page.getByRole("button", { name: /假主題/ }).click();
  await page.getByRole("button", { name: "重新搜尋" }).click();

  await expect(page.getByText("每個主題 10 分鐘內只抓一次")).toBeVisible();
  await expect(page.getByRole("heading", { name: "虛構的領域文章" })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});
