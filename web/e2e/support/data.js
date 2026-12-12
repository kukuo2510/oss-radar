// 全部都是自編的假資料，不是從任何真實來源抓來的。
export const PREFIX = "/__mock_api";

const NOW = "2026-01-15T08:00:00Z";

export function readingItem(over = {}) {
  return {
    id: 1,
    status: "ready",
    source: "arxiv",
    url: "https://example.com/paper-1",
    title: "A Made-up Paper About Testing",
    title_zh: "一篇虛構的測試論文",
    one_line: "這是假資料的一句話摘要。",
    authors: ["測試作者"],
    created_at: NOW,
    progress_done: 0,
    progress_total: 0,
    read_progress: 0,
    archived_at: null,
    error: null,
    ...over,
  };
}

// 夠長的內文（40 段），在手機高度一定捲得動。
export function readingDetail(over = {}) {
  const ids = Array.from({ length: 40 }, (_, i) => `p${i + 1}`);
  const blocks = ids.map((id, i) => ({
    id,
    type: "paragraph",
    translate: true,
    text: `English paragraph number ${i + 1}. This sentence is filler made up for the test suite.`,
  }));
  const trBlocks = Object.fromEntries(
    ids.map((id, i) => [id, { status: "ok", text: `第 ${i + 1} 段的假翻譯，內容是為了測試而寫的填充文字。` }])
  );
  return {
    ...readingItem(),
    doc: {
      source: "arxiv",
      url: "https://example.com/paper-1",
      title: "A Made-up Paper About Testing",
      authors: ["測試作者"],
      published_at: NOW,
      blocks,
    },
    translation: {
      title_zh: "一篇虛構的測試論文",
      model: "fake-model",
      blocks: trBlocks,
      summary: {
        one_line: "假的重點整理。",
        key_points: [{ text: "第二個假重點在第二十五段", blocks: ["p25"] }],
      },
    },
    ...over,
  };
}

export function feedItem(over = {}) {
  const source = over.source ?? "github";
  const source_id = over.source_id ?? "fake/repo-one";
  return {
    source,
    source_id,
    title: source_id,
    url: `https://example.com/${source_id}`,
    description: "虛構的項目說明。",
    metric: 123,
    ...over,
  };
}

export function topic(over = {}) {
  return { id: 1, label: "假主題", query: "fake topic", item_count: 1, last_fetched_at: NOW, ...over };
}
