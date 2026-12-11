import { card, nav, searchBox, searchSubmit } from "./support/actions";
import { feedItem } from "./support/data";
import { expect, test } from "./support/test";

const found = feedItem({ source: "arxiv", source_id: "0000.00009", title: "虛構的搜尋結果" });

async function openSearch(page) {
  await page.goto("/");
  await nav(page, "搜尋").click();
}

test("送出搜尋：帶查詢字串與筆數，顯示結果", async ({ page, api }) => {
  api.on("GET", /^\/search$/, () => ({ json: [found] }));
  await openSearch(page);
  await searchBox(page).fill("長期記憶 & agent");
  await searchSubmit(page).click();

  await expect(card(page, "虛構的搜尋結果")).toBeVisible();
  expect(api.find("GET", "/search").map((c) => c.query)).toEqual([{ q: "長期記憶 & agent", limit: "20" }]);
});

test("空白的查詢不送出", async ({ page, api }) => {
  await openSearch(page);
  await searchSubmit(page).click();
  await searchBox(page).fill("   ");
  await searchBox(page).press("Enter");
  await searchSubmit(page).click();
  await page.waitForTimeout(300);
  expect(api.count("GET", "/search")).toBe(0);
  await expect(page.getByText("找不到相關項目")).toBeHidden();

  // 對照組：同一個表單填了字就會送。
  await searchBox(page).fill("agent");
  await searchBox(page).press("Enter");
  await expect.poll(() => api.count("GET", "/search")).toBe(1);
});

test("沒有結果時顯示說明", async ({ page, api }) => {
  api.on("GET", /^\/search$/, () => ({ json: [] }));
  await openSearch(page);
  await searchBox(page).fill("nothing");
  await searchBox(page).press("Enter");
  await expect(page.getByText("找不到相關項目")).toBeVisible();
});
