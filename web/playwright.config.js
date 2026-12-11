import fs from "node:fs";
import { defineConfig } from "@playwright/test";

// 用獨立的 port，且不沿用既有的 dev server：避免接到指向真實後端的那一台。
const PORT = 5199;

// 一律用本機已安裝的瀏覽器（不下載 Playwright 瀏覽器）：優先 Chrome，沒有就用 Edge。
function channel() {
  const candidates = [
    `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env["PROGRAMFILES(X86)"]}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/opt/google/chrome/chrome",
  ];
  return candidates.some((p) => fs.existsSync(p)) ? "chrome" : "msedge";
}

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: channel(),
    viewport: { width: 375, height: 740 },
    locale: "zh-TW",
    // Service Worker 發出的請求 page.route 攔不到，測試時整個擋掉。
    serviceWorkers: "block",
  },
  webServer: {
    command: `npx vite --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    // 同源的假 API 路徑：就算有請求沒被攔到，也只會打到 vite 自己，不會碰到任何後端。
    // 行程環境變數的優先序高於 .env 檔。
    env: { VITE_API_BASE: "/__mock_api" },
  },
});
