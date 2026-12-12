// 深讀清單項目的分組、狀態文字與進度（沿用舊版 components/ReadingList.jsx 的規則與用語）。
export const READ_DONE = 0.98;

export const STATES = [
  { key: "unread", label: "待讀", empty: "沒有待讀的文章" },
  { key: "working", label: "處理中", empty: "沒有處理中的文章" },
  { key: "done", label: "已讀", empty: "還沒有讀完的文章" },
  { key: "archived", label: "封存", empty: "沒有封存的文章" },
];

// 失敗的項目也算「處理中」，重試和移除都在那裡。
export function stateOf(item) {
  if (item.archived_at) return "archived";
  if (item.status !== "ready") return "working";
  return item.read_progress >= READ_DONE ? "done" : "unread";
}

// 後端還沒部署封存功能時，清單裡沒有 archived_at 這個欄位。
export function supportsArchive(items) {
  return items.some((item) => item.archived_at !== undefined);
}

export function timeAgo(iso) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "剛剛";
  if (min < 60) return `${min} 分鐘前`;
  if (min < 60 * 24) return `${Math.round(min / 60)} 小時前`;
  return `${Math.round(min / 1440)} 天前`;
}

export function statusText(item) {
  switch (item.status) {
    case "queued":
      return "排隊中 · 等翻譯站處理";
    case "fetching":
      return "抓取全文中…";
    case "translating":
      return `翻譯中 · ${item.progress_done} / ${item.progress_total} 段`;
    case "ready":
      if (item.read_progress >= READ_DONE) return "已讀完";
      return item.read_progress > 0.01 ? `已讀 ${Math.round(item.read_progress * 100)}%` : "翻譯完成 · 尚未開始";
    default:
      return "";
  }
}

export function progressPct(item) {
  if (item.status === "translating" && item.progress_total) return (item.progress_done / item.progress_total) * 100;
  if (item.status === "ready") return item.read_progress * 100;
  return 0;
}
