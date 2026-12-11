import { card, sourceFilter } from "./support/actions";
import { feedItem } from "./support/data";
import { expect, test } from "./support/test";

test("今日的分類篩選", async ({ page, api }) => {
  api.db.recommendations = [
    feedItem({ source: "github", source_id: "fake/repo-one" }),
    feedItem({ source: "hackernews", source_id: "fake-hn", title: "虛構的推薦文章" }),
  ];
  api.db.trending = [feedItem({ source: "huggingface_models", source_id: "fake/model-one" })];

  const repo = card(page, "fake/repo-one");
  const article = card(page, "虛構的推薦文章");
  const paper = card(page, "虛構的最新論文");
  const model = card(page, "fake/model-one");
  const empty = page.getByText("這個分類目前沒有推薦");

  // 依序是 repo、article、paper、model、「沒有推薦」提示是否看得到。
  async function pick(label, expected) {
    await sourceFilter(page, label).click();
    await expect(sourceFilter(page, label)).toHaveAttribute("aria-pressed", "true");
    for (const [i, locator] of [repo, article, paper, model, empty].entries()) {
      await expect(locator).toBeVisible({ visible: expected[i] });
    }
  }

  await page.goto("/");
  await expect(repo).toBeVisible();
  await pick("專案", [true, false, false, false, false]);
  await pick("論文", [false, false, true, false, true]);
  await pick("模型", [false, false, false, true, true]);
  await pick("文章", [false, true, false, false, false]);
  await pick("全部", [true, true, true, true, false]);
});

test("今日載入失敗可以重試", async ({ page, api }) => {
  // 用旗標而不是「第一次失敗」：開發模式的 StrictMode 初次載入會打兩次。
  let failing = true;
  api.on("GET", /^\/recommendations$/, () =>
    failing ? { status: 500, json: { detail: "假的錯誤" } } : { json: api.db.recommendations }
  );

  await page.goto("/");
  await expect(page.getByText(/載入失敗/)).toBeVisible();
  await expect(card(page, "fake/repo-one")).toHaveCount(0);

  failing = false;
  await page.getByRole("button", { name: "重試" }).click();
  await expect(card(page, "fake/repo-one")).toBeVisible();
  await expect(page.getByText(/載入失敗/)).toBeHidden();
});
