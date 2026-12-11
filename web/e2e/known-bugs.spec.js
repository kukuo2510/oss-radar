// 已知的 bug：用 test.fail() 標記「目前預期會失敗」。修好之後 Playwright 會回報「預期失敗卻通過」，
// 那時把 test.fail() 改回 test()。
import { openReader } from "./support/actions";
import { expect, test } from "./support/test";

test.fail("閱讀頁返回鈕連點兩下，仍停在深讀清單", async ({ page }) => {
  // 先墊一頁同源的靜態檔當「上一頁」，多退一步才看得出離開了網站。
  await page.goto("/manifest.json");
  await page.goto("/");
  await openReader(page);

  // 在同一個工作裡點兩次：history.back() 還沒生效時第二下就進來，結果固定。
  await page.getByRole("button", { name: "返回深讀清單" }).evaluate((el) => {
    el.click();
    el.click();
  });
  // 第一步返回時清單會短暫出現，等兩步都走完再檢查。
  await page.waitForTimeout(1000);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "深讀" })).toBeVisible();
});

test.fail("捲動後 1.5 秒內返回，進度仍會送出", async ({ page, api }) => {
  await page.goto("/");
  await openReader(page);
  await page.getByRole("main").evaluate((el) => {
    el.scrollTop = 0.6 * (el.scrollHeight - el.clientHeight);
  });
  await page.waitForTimeout(200);
  await page.getByRole("button", { name: "返回深讀清單" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "深讀" })).toBeVisible();

  await expect.poll(() => api.count("PATCH", "/reading/1"), { timeout: 3000 }).toBe(1);
  expect(api.find("PATCH", "/reading/1")[0].body.read_progress).toBeCloseTo(0.6, 2);
});
