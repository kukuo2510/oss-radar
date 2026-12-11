// 閱讀頁（舊版 components/Reader.jsx）。資料直接呼叫 src/api.js（getReading、saveReadingProgress）。
// props:
//   id                       文章 id（App 以它當 key，換文章會重新掛載）。
//   onBack(): void           返回清單。連點防護與 history 都在外殼，這裡直接呼叫即可。
//   onProgressSaved(): void  進度 PATCH 成功後呼叫，讓清單重新載入。
// 進度：1500ms 防抖；按返回時先送出未送的進度再呼叫 onBack，系統返回造成的卸載也要送。
// 版面：自己的根節點要蓋滿畫面（fixed inset-0、不透明底色）；<main> 當唯一的捲動容器。
// 要離場動畫就讓根節點是 motion 元件並給 exit（外殼已包 AnimatePresence）。
// Radix 的 Sheet 等 portal 掛在 body 底下，不在 data-theme 範圍內，要指定 container 或另外處理。
// data-theme 的變數覆寫在 src/next/styles/prose.css，app.css 沒有載入；要用就在本畫面 import（或複製到 screens/reader/）。
// 子元件放在 screens/reader/。
import { ArrowLeft } from "lucide-react";
import { Button } from "@/next/components/ui/button";

export default function ReaderScreen({ id, onBack }) {
  return (
    <div className="fixed inset-0 z-10 flex flex-col bg-background">
      <header className="mx-auto w-full max-w-[560px] px-2 pt-[calc(8px+env(safe-area-inset-top,0px))]">
        <Button variant="ghost" className="size-11" aria-label="返回深讀清單" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
        </Button>
      </header>
      <main className="mx-auto w-full max-w-[560px] flex-1 overflow-y-auto px-4">
        <h1 className="font-heading text-[26px] font-bold">閱讀</h1>
        <p className="text-sm text-muted-foreground">文章 {id} 的閱讀畫面還在搬遷中。</p>
      </main>
    </div>
  );
}
