// 返回時會補送進度，這裡確保補送不會把原本讀到的位置蓋掉。
import { openReader } from "./support/actions";
import { readingDetail, readingItem } from "./support/data";
import { expect, test } from "./support/test";

async function openAndLeave(page, api, read_progress, waitMs) {
  api.db.reading = [readingItem({ read_progress })];
  api.db.details = { 1: readingDetail({ read_progress }) };
  await page.goto("/");
  // 已讀完的文章在「已讀」分頁。
  if (read_progress >= 0.98) {
    await page.getByRole("navigation", { name: "主要導覽" }).getByRole("button", { name: "深讀" }).click();
    await page.getByRole("tab", { name: /已讀/ }).click();
    await page.getByRole("button", { name: "一篇虛構的測試論文" }).click();
  } else {
    await openReader(page);
  }
  await page.waitForTimeout(waitMs);
  await page.getByRole("button", { name: "返回深讀清單" }).click();
  await page.waitForTimeout(2000);
  return api.find("PATCH", "/reading/1").map((r) => r.body.read_progress);
}

test("已讀完的文章打開就返回，不會把進度改小", async ({ page, api }) => {
  const sent = await openAndLeave(page, api, 1, 0);
  expect(sent.filter((v) => v < 0.98)).toEqual([]);
});

for (const waitMs of [0, 50, 300]) {
  test(`讀到一半的文章打開 ${waitMs}ms 就返回，進度維持原值`, async ({ page, api }) => {
    const sent = await openAndLeave(page, api, 0.5, waitMs);
    for (const value of sent) expect(value).toBeCloseTo(0.5, 2);
  });
}

test("讀完後點文末重點跳回段落，不會變回待讀", async ({ page, api }) => {
  await page.goto("/");
  await openReader(page);
  await page.waitForTimeout(300);
  await page.getByRole("main").evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect.poll(() => api.count("PATCH", "/reading/1"), { timeout: 4000 }).toBe(1);

  await page.getByRole("button", { name: /第二個假重點在第二十五段/ }).click();
  await expect(page.locator("#blk-p25")).toBeInViewport();
  await page.waitForTimeout(2500);
  const sent = api.find("PATCH", "/reading/1").map((r) => r.body.read_progress);
  expect(sent.length).toBeGreaterThan(1);
  expect(sent.filter((v) => v < 0.98)).toEqual([]);
});
