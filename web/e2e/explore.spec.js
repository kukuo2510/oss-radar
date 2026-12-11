import { card, nav, sourceFilter, tagFilter } from "./support/actions";
import { feedItem } from "./support/data";
import { expect, test } from "./support/test";

const item = (source_id, title) => feedItem({ source: "github", source_id, title });

// 依篩選參數回不同資料，畫面才看得出有沒有照參數更新。
function stubItems(api) {
  api.on("GET", /^\/items$/, ({ query }) => {
    const { source, tag } = query;
    if (source === "huggingface_datasets") return { json: [] };
    return { json: [item(`fake/${source ?? "any"}-${tag ?? "any"}`, `項目 ${source ?? "任何"} ${tag ?? "任何"}`)] };
  });
}

// 探索頁的列表一次要 30 筆；今日頁也打 /items（5 筆），用筆數分開。
const lastQuery = (api) =>
  api
    .find("GET", "/items")
    .map((c) => c.query)
    .filter((q) => q.limit === "30")
    .at(-1);

async function openExplore(page, api) {
  stubItems(api);
  await page.goto("/");
  await nav(page, "探索").click();
  await expect(card(page, "項目 任何 任何")).toBeVisible();
  expect(lastQuery(api)).toEqual({ limit: "30" });
}

test("探索全部：來源篩選帶 source 參數並更新列表", async ({ page, api }) => {
  await openExplore(page, api);

  for (const [label, source] of [
    ["論文", "arxiv"],
    ["專案", "github"],
    ["模型", "huggingface_models"],
    ["文章", "hackernews"],
  ]) {
    await sourceFilter(page, label).click();
    await expect(card(page, `項目 ${source} 任何`)).toBeVisible();
    await expect(sourceFilter(page, label)).toHaveAttribute("aria-pressed", "true");
    expect(lastQuery(api)).toEqual({ limit: "30", source });
  }

  await sourceFilter(page, "資料集").click();
  await expect(page.getByText("沒有符合的項目")).toBeVisible();
  expect(lastQuery(api)).toEqual({ limit: "30", source: "huggingface_datasets" });

  await sourceFilter(page, "全部").click();
  await expect(card(page, "項目 任何 任何")).toBeVisible();
  expect(lastQuery(api)).toEqual({ limit: "30" });
});

test("探索全部：標籤篩選帶 tag 參數，可和來源併用", async ({ page, api }) => {
  await openExplore(page, api);

  await tagFilter(page, "假標籤").click();
  await expect(card(page, "項目 任何 假標籤")).toBeVisible();
  await expect(tagFilter(page, "假標籤")).toHaveAttribute("aria-pressed", "true");
  expect(lastQuery(api)).toEqual({ limit: "30", tag: "假標籤" });

  await sourceFilter(page, "專案").click();
  await expect(card(page, "項目 github 假標籤")).toBeVisible();
  expect(lastQuery(api)).toEqual({ limit: "30", source: "github", tag: "假標籤" });

  await tagFilter(page, "全部主題").click();
  await expect(card(page, "項目 github 任何")).toBeVisible();
  expect(lastQuery(api)).toEqual({ limit: "30", source: "github" });
});
