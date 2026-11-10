export const MODES = [
  { key: "zh", label: "中文" },
  { key: "both", label: "對照" },
  { key: "en", label: "原文" },
];
export const THEMES = [
  { key: "auto", label: "跟隨系統" },
  { key: "light", label: "淺色" },
  { key: "dark", label: "深色" },
  { key: "soft", label: "柔光" },
];
export const SETTINGS_KEY = "oss-radar-reader-settings";

// 閱讀偏好只存在這台裝置的瀏覽器裡；讀不到（無痕模式等）就用預設值。
export function loadSettings() {
  try {
    return { mode: "zh", theme: "auto", fontSize: 18, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
  } catch {
    return { mode: "zh", theme: "auto", fontSize: 18 };
  }
}

export function saveSettings(s) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // 存不了就算了，下次用預設值
  }
}

export function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}
