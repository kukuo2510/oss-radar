import { expect, test } from "./support/test";

const TOAST = "已加入深讀清單，雲端翻譯站每小時處理一次";

for (const [param, value] of [
  ["url", "https://example.com/shared-paper"],
  ["text", "看看這篇 https://example.com/shared-post"],
]) {
  test(`?${param}= 分享進來：POST /reading、出提示、開在深讀`, async ({ page, api }) => {
    await page.goto(`/?${param}=${encodeURIComponent(value)}`);

    await expect(page.getByText(TOAST)).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "深讀" })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    expect(api.find("POST", "/reading").map((c) => c.body)).toEqual([{ url: value }]);
  });
}

test("分享失敗時顯示後端給的原因", async ({ page, api }) => {
  api.on("POST", /^\/reading$/, () => ({ status: 400, json: { detail: "假的失敗原因" } }));
  await page.goto("/?text=hello");
  await expect(page.getByText("沒有加入：假的失敗原因")).toBeVisible();
});

test("一般開啟：停在今日，不會 POST", async ({ page, api }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "今日雷達" })).toBeVisible();
  expect(api.count("POST", "/reading")).toBe(0);
});
