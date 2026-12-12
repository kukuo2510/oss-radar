// 公式排版與刪除文章。
import { nav, openReader, readerBlock } from "./support/actions";
import { readingDetail, readingItem } from "./support/data";
import { expect, test } from "./support/test";

function mathDetail(source) {
  const detail = readingDetail();
  detail.doc.source = source;
  detail.doc.blocks[0].text = "Costs $4 per million and $20 total.";
  detail.translation.blocks.p1.text = "每百萬 $4，總共 $20。";
  detail.doc.blocks[1].text = "The state $h_{t}$ is updated.";
  detail.translation.blocks.p2.text = "狀態 $h_{t}$ 會更新。";
  detail.doc.blocks.push(
    { id: "m1", type: "math", label: "(1)", text: "\\displaystyle\\mathrm{FFN}(x) \\\\ \\displaystyle=\\max(0,x)" },
    { id: "m2", type: "math", text: "\\notacommand{" }
  );
  return detail;
}

test("論文裡的公式排版顯示，不露出 LaTeX 原始碼", async ({ page, api }) => {
  const detail = mathDetail("arxiv");
  detail.doc.blocks[1].text = "Only $h_{t}$ here.";
  detail.translation.blocks.p1.text = "段落一。";
  api.db.details[1] = detail;
  await page.goto("/");
  await openReader(page);

  await expect(readerBlock(page, "p2").locator(".katex")).toHaveCount(1);
  await expect(readerBlock(page, "p2")).not.toContainText("$");
  await expect(readerBlock(page, "m1").locator(".katex-display")).toHaveCount(1);
  await expect(readerBlock(page, "m1")).toContainText("(1)");
  // 排不出來的公式退回原始碼，不能整段消失。
  await expect(readerBlock(page, "m2")).toContainText("\\notacommand{");
});

test("X 文章的 $ 是美元，不當成公式", async ({ page, api }) => {
  api.db.details[1] = mathDetail("x");
  await page.goto("/");
  await openReader(page);

  await expect(readerBlock(page, "p1")).toContainText("每百萬 $4，總共 $20。");
  await expect(readerBlock(page, "p1").locator(".katex")).toHaveCount(0);
});

test("翻譯好的文章可以刪除，取消確認就不刪", async ({ page, api }) => {
  api.db.reading = [readingItem({ source: "x" })];
  await page.goto("/");
  await nav(page, "深讀").click();
  const remove = page.getByRole("button", { name: "刪除文章" });

  page.once("dialog", (d) => d.dismiss());
  await remove.click();
  await page.waitForTimeout(300);
  expect(api.count("DELETE", "/reading/1")).toBe(0);

  page.once("dialog", (d) => d.accept());
  await remove.click();
  await expect(page.getByText("沒有待讀的文章")).toBeVisible();
  expect(api.count("DELETE", "/reading/1")).toBe(1);
});
