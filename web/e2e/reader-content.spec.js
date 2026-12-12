import { openReader, readerBlock, readerCredit } from "./support/actions";
import { readingDetail } from "./support/data";
import { expect, test } from "./support/test";

test("中文模式點段落展開原文，再點收合", async ({ page }) => {
  const english = page.getByText("English paragraph number 1. This sentence");
  const chinese = page.getByText("第 1 段的假翻譯，內容是為了測試而寫的填充文字。");

  await page.goto("/");
  await openReader(page);
  await expect(english).toBeHidden();
  await chinese.click();
  await expect(english).toBeVisible();
  await expect(chinese).toBeVisible();
  await chinese.click();
  await expect(english).toBeHidden();
});

test("重點整理放在內文之後，內文段落不插重點標籤", async ({ page, api }) => {
  const detail = readingDetail();
  detail.translation.summary.key_points = [{ text: "假重點甲", blocks: ["p3"] }];
  api.db.details[1] = detail;
  await page.goto("/");
  await openReader(page);

  const summary = page.getByRole("region", { name: "重點整理" });
  await expect(summary).toContainText("假重點甲");
  await expect(readerBlock(page, "p3")).not.toContainText("重點");
  // 在最後一段之後。
  const afterBody = await summary.evaluate(
    (el) => !!(document.getElementById("blk-p40").compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
  );
  expect(afterBody).toBe(true);
});

test("文末出處段落：原標題、作者、原文連結與分享來源", async ({ page, api }) => {
  const detail = readingDetail();
  detail.doc.shared_url = "https://example.com/shared-from";
  api.db.details[1] = detail;
  await page.goto("/");
  await openReader(page);

  const credit = readerCredit(page);
  await expect(credit).toContainText("出處");
  await expect(credit).toContainText("A Made-up Paper About Testing");
  await expect(credit).toContainText("測試作者 · 2026.01.15");
  await expect(credit).toContainText("40/40 段通過自動檢查");
  await expect(credit.getByRole("link", { name: /^example\.com\/paper-1/ })).toHaveAttribute(
    "href",
    "https://example.com/paper-1"
  );
  await expect(credit.getByRole("link", { name: /分享來源：example\.com\/shared-from/ })).toHaveAttribute(
    "href",
    "https://example.com/shared-from"
  );
});
