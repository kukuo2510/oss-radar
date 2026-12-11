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
