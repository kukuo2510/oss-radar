import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// 設定文件：https://vite.dev/config/
export default defineConfig({
  // Tailwind 只處理有 @import "tailwindcss" 的樣式檔（src/next 的原型與 src/app 的新版），現有頁面不受影響。
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    // 兩個入口：正式 App 和新版介面原型（假資料）。
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        prototype: fileURLToPath(new URL('./prototype.html', import.meta.url)),
      },
    },
  },
  server: {
    host: true, // 同時監聽區域網路（LAN），這樣才能用手機開啟開發中的頁面
    port: 5173,
  },
})
