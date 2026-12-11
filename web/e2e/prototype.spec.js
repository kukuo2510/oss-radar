// 新版原型的煙霧測試：假資料、不呼叫 API、375px 不橫向捲動、返回後停在原位。
import { nav } from "./support/actions";
import { expect, test } from "./support/test";

test.use({ viewport: { width: 375, height: 667 } });

const overflowX = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
const panel = (page, name) => page.getByRole("region", { name, exact: true });
const scrollTop = (locator) => locator.evaluate((el) => el.scrollTop);

let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/prototype.html");
  await expect(page.getByRole("button", { name: "加入深讀" }).first()).toBeVisible();
});

test.afterEach(async ({ api }) => {
  expect(api.calls, "原型不可呼叫任何 API").toEqual([]);
  expect(errors).toEqual([]);
});

test("加入深讀出提示，切分頁後捲動位置還在", async ({ page }) => {
  const add = page.getByRole("button", { name: "加入深讀" }).first();
  await add.click();
  await expect(page.getByText("已加入深讀清單")).toBeVisible();

  const today = panel(page, "今日");
  await today.evaluate((el) => (el.scrollTop = 300));
  await nav(page, "深讀").click();
  await page.getByRole("radio", { name: /處理中/ }).click();
  await expect(panel(page, "深讀").getByRole("article")).toHaveCount(2); // 剛加入的＋示範用的失敗項目
  await nav(page, "今日").click();
  expect(await scrollTop(today)).toBe(300);
  expect(await overflowX(page)).toBe(false);
});

test("閱讀頁：四格跳段高亮、設定、瀏覽器返回停在原位", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 300 });
  await nav(page, "深讀").click();
  const list = panel(page, "深讀");
  await list.evaluate((el) => (el.scrollTop = 60));
  const before = await scrollTop(list);
  expect(before).toBeGreaterThan(0);
  // 用 DOM click，避免測試工具為了點擊先把清單捲到別的位置。
  await list.getByRole("button", { name: /有限預算下的代理記憶/ }).evaluate((el) => el.click());

  await page.getByRole("button", { name: /限制/ }).click();
  const target = page.locator("#blk-p11");
  await expect(target).toHaveAttribute("data-highlight", "true");
  await expect(target).toBeInViewport();
  expect(await overflowX(page)).toBe(false);

  await page.getByRole("button", { name: "字級與主題" }).click();
  await page.getByRole("radio", { name: "深色" }).click();
  await page.getByRole("slider", { name: "字級" }).press("End");
  await expect(page.getByText("22px")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.evaluate(() => history.back());
  await expect(page.getByRole("button", { name: "返回" })).toHaveCount(0);
  expect(await scrollTop(list)).toBe(before);
});

test("示範喚醒會出現說明與骨架畫面，之後恢復", async ({ page }) => {
  await page.getByRole("button", { name: "示範喚醒" }).click();
  await expect(page.getByText("伺服器喚醒中")).toBeVisible();
  await expect(page.getByLabel("載入中")).toBeVisible();
  await expect(page.getByRole("button", { name: "加入深讀" }).first()).toBeVisible({ timeout: 8000 });
});

test("連點返回只關閱讀頁，不會離開網站", async ({ page }) => {
  await nav(page, "深讀").click();
  await panel(page, "深讀").getByRole("button", { name: /有限預算下的代理記憶/ }).click();
  await page.getByRole("button", { name: "返回", exact: true }).dblclick();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/prototype\.html$/);
  await expect(panel(page, "深讀")).toBeVisible();
});
