// 出錯與中斷時的行為：載入失敗、舊回應、分享失敗、切走 App。
import { card, nav, openReader, searchBox, searchSubmit, sourceFilter } from "./support/actions";
import { feedItem } from "./support/data";
import { expect, test } from "./support/test";

const fail = () => ({ status: 500, json: { detail: "假的伺服器錯誤" } });
const item = (title) => feedItem({ source: "arxiv", source_id: title, title });

test("探索載入失敗：顯示錯誤而不是「沒有符合的項目」，可以重試", async ({ page, api }) => {
  let broken = true;
  api.on("GET", /^\/items$/, ({ query }) =>
    query.limit === "30" && broken ? fail() : { json: [item("虛構的重試結果")] }
  );
  await page.goto("/");
  await nav(page, "探索").click();

  await expect(page.getByRole("alert")).toContainText("載入失敗");
  await expect(page.getByText("沒有符合的項目")).toBeHidden();

  broken = false;
  await page.getByRole("button", { name: "重試" }).click();
  await expect(card(page, "虛構的重試結果")).toBeVisible();
  await expect(page.getByRole("alert")).toBeHidden();
});

test("探索快速切篩選：晚到的舊回應不會蓋掉目前的清單", async ({ page }) => {
  // 論文的回應故意拖慢，專案的立刻回。
  await page.route("**/__mock_api/items?*", async (route) => {
    const source = new URL(route.request().url()).searchParams.get("source");
    if (source === "arxiv") await new Promise((r) => setTimeout(r, 800));
    await route.fulfill({ json: [item(`清單 ${source ?? "全部"}`)] });
  });
  await page.goto("/");
  await nav(page, "探索").click();
  await expect(card(page, "清單 全部")).toBeVisible();

  await sourceFilter(page, "論文").click();
  await sourceFilter(page, "專案").click();
  await expect(card(page, "清單 github")).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(card(page, "清單 github")).toBeVisible();
  await expect(card(page, "清單 arxiv")).toBeHidden();
});

test("搜尋失敗：顯示錯誤而不是「找不到」，可以重試", async ({ page, api }) => {
  let broken = true;
  api.on("GET", /^\/search$/, () => (broken ? fail() : { json: [item("虛構的搜尋結果")] }));
  await page.goto("/");
  await nav(page, "搜尋").click();
  await searchBox(page).fill("agent");
  await searchSubmit(page).click();

  await expect(page.getByRole("alert")).toContainText("搜尋失敗");
  await expect(page.getByText("找不到相關項目")).toBeHidden();

  broken = false;
  await page.getByRole("button", { name: "重試" }).click();
  await expect(card(page, "虛構的搜尋結果")).toBeVisible();
});

test("分享加入失敗：網址留在貼上欄位，可以再送一次", async ({ page, api }) => {
  let broken = true;
  api.on("POST", /^\/reading$/, () => (broken ? fail() : { json: { id: 99 } }));
  await page.goto(`/?text=${encodeURIComponent("看看這篇 https://example.com/shared-post")}`);

  const input = page.getByRole("textbox", { name: "文章網址" });
  await expect(input).toHaveValue("https://example.com/shared-post");

  broken = false;
  await page.getByRole("button", { name: "加入", exact: true }).click();
  await expect(input).toBeHidden();
  expect(api.find("POST", "/reading").at(-1).body).toEqual({ url: "https://example.com/shared-post" });
});

test("切到別的 App 時立刻送出閱讀進度", async ({ page, api }) => {
  await page.goto("/");
  await openReader(page);
  await page.waitForTimeout(300);
  await page.getByRole("main").evaluate((el) => {
    el.scrollTop = (el.scrollHeight - el.clientHeight) * 0.6;
  });
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });

  // 一般的防抖要 1500ms，這裡 700ms 內就要送出。
  await expect.poll(() => api.count("PATCH", "/reading/1"), { timeout: 700 }).toBe(1);
  expect(api.find("PATCH", "/reading/1")[0].body.read_progress).toBeCloseTo(0.6, 1);
});
