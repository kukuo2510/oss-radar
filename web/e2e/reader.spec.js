import { nav, openReader, readerBackground, scrollRatio } from "./support/actions";
import { readingDetail, readingItem } from "./support/data";
import { expect, test } from "./support/test";

test("開啟閱讀頁用 pushState，瀏覽器返回回到清單", async ({ page }) => {
  await page.goto("/");
  const before = await page.evaluate(() => history.length);
  await openReader(page);
  expect(await page.evaluate(() => history.length)).toBe(before + 1);

  await page.evaluate(() => history.back());
  await expect(page.getByRole("heading", { level: 1, name: "深讀" })).toBeVisible();
  await expect(page.getByRole("button", { name: "返回深讀清單" })).toBeHidden();
});

test("閱讀頁的返回鈕回到清單", async ({ page }) => {
  await page.goto("/");
  await openReader(page);
  await page.getByRole("button", { name: "返回深讀清單" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "深讀" })).toBeVisible();
});

test("依 read_progress 還原捲動位置", async ({ page, api }) => {
  api.db.details[1] = readingDetail({ read_progress: 0.5 });
  await page.goto("/");
  await openReader(page);
  await expect.poll(() => scrollRatio(page)).toBeCloseTo(0.5, 2);
});

test("已讀完（0.98 以上）的文章從頭開始", async ({ page, api }) => {
  api.db.reading = [readingItem({ read_progress: 1 })];
  api.db.details[1] = readingDetail({ read_progress: 1 });
  await page.goto("/");
  await nav(page, "深讀").click();
  await page.getByRole("tab", { name: /已讀/ }).click();
  await page.getByRole("button", { name: "一篇虛構的測試論文" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "一篇虛構的測試論文" })).toBeVisible();
  await page.waitForTimeout(300);
  expect(await scrollRatio(page)).toBe(0);
});

test("停止捲動約 1.5 秒後才 PATCH 一次進度", async ({ page, api }) => {
  await page.goto("/");
  await openReader(page);

  let lastScroll = 0;
  for (const ratio of [0.2, 0.4, 0.6]) {
    lastScroll = Date.now();
    await page.getByRole("main").evaluate((el, r) => {
      el.scrollTop = r * (el.scrollHeight - el.clientHeight);
    }, ratio);
    await page.waitForTimeout(200);
  }
  expect(api.count("PATCH", "/reading/1")).toBe(0);

  await expect.poll(() => api.count("PATCH", "/reading/1")).toBe(1);
  const [patch] = api.find("PATCH", "/reading/1");
  expect(patch.body.read_progress).toBeCloseTo(0.6, 2);
  expect(patch.at - lastScroll).toBeGreaterThanOrEqual(1400);
  expect(patch.at - lastScroll).toBeLessThan(4000);
});

test("點重點整理會捲到依據段落並閃爍", async ({ page }) => {
  await page.goto("/");
  await openReader(page);
  const target = page.locator("#blk-p25");
  await expect(target).not.toBeInViewport();

  await page.getByRole("button", { name: /第二個假重點在第二十五段/ }).click();
  // 閃爍是一段動畫；只看「有沒有動畫在跑」，不綁定 class 名稱。
  await expect.poll(() => target.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
  await expect(target).toBeInViewport();
});

test("閱讀主題、字級、模式重整後保留", async ({ page }) => {
  const english = page.getByText("English paragraph number 1. This sentence");
  const chinese = page.getByText("第 1 段的假翻譯，內容是為了測試而寫的填充文字。");
  const settingsButton = page.getByRole("button", { name: "字級與主題" });
  const dark = page.getByRole("group", { name: "閱讀主題" }).getByRole("button", { name: "深色" });
  const both = page.getByRole("group", { name: "閱讀模式" }).getByRole("button", { name: "對照" });

  await page.goto("/");
  await openReader(page);
  await expect(english).toBeHidden();
  const lightBackground = await readerBackground(page);
  await settingsButton.click();
  await dark.click();
  await page.getByRole("slider").fill("21");
  const darkBackground = await readerBackground(page);
  expect(darkBackground).not.toBe(lightBackground);
  // 新版的設定面板可能蓋住內文，先關掉再操作模式。
  await page.keyboard.press("Escape");
  await both.click();

  await page.reload();
  await openReader(page);
  await expect(english).toBeVisible();
  await expect(both).toHaveAttribute("aria-pressed", "true");
  await expect(chinese).toHaveCSS("font-size", "21px");
  expect(await readerBackground(page)).toBe(darkBackground);
  await settingsButton.click();
  await expect(dark).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("slider")).toHaveValue("21");
});
