import { expect } from "./test";

export function nav(page, name) {
  return page.getByRole("navigation", { name: "主要導覽" }).getByRole("button", { name });
}

// 從首頁走到深讀清單，打開指定標題的文章。
export async function openReader(page, title = "一篇虛構的測試論文") {
  await nav(page, "深讀").click();
  await page.getByRole("button", { name: title }).click();
  await expect(page.getByRole("button", { name: "返回深讀清單" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

// 閱讀頁的捲動比例（0～1）。
export function scrollRatio(page) {
  return page.getByRole("main").evaluate((el) => el.scrollTop / (el.scrollHeight - el.clientHeight));
}

// 返回鈕所在區域實際呈現的底色，用來確認閱讀主題有套用。
export function readerBackground(page) {
  return page.getByRole("button", { name: "返回深讀清單" }).evaluate((el) => {
    for (let node = el; node; node = node.parentElement) {
      const color = getComputedStyle(node).backgroundColor;
      if (color !== "rgba(0, 0, 0, 0)") return color;
    }
    return null;
  });
}

// ---- 以下定位依賴目前版面；介面改版時只改這裡 ----

export function searchBox(page) {
  return page.getByRole("searchbox", { name: "搜尋關鍵字" });
}

// 底部導覽也有一顆「搜尋」，所以限定在搜尋表單裡找。
export function searchSubmit(page) {
  return page.getByRole("search").getByRole("button", { name: "搜尋" });
}

// 來源篩選（今日與探索「全部」共用名稱）。
export function sourceFilter(page, name) {
  return page.getByRole("group", { name: "來源篩選" }).getByRole("button", { name, exact: true });
}

// 探索「全部」的標籤篩選；按鈕名稱帶使用次數，所以只比對開頭。
export function tagFilter(page, tag) {
  return page.getByRole("group", { name: "主題篩選" }).getByRole("button", { name: new RegExp(`^${tag}`) });
}

// 列表上的一張項目卡片（用標題找）。
export function card(page, title) {
  return page.getByRole("article").filter({ hasText: title });
}

// 閱讀頁裡的單一段落（含重點標籤）。
export function readerBlock(page, id) {
  return page.locator(`#blk-${id}`);
}

// 閱讀頁文末的出處段落。
export function readerCredit(page) {
  return page.getByRole("complementary");
}
