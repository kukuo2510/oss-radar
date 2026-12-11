// 深讀清單（舊版 components/ReadingList.jsx）。資料直接呼叫 src/api.js
// （getReadingList、getReaderWorker、addReading、retryReading、deleteReading），不用全域 store。
// props:
//   active: boolean       清單看得到時為 true。15 秒輪詢只在 true 時跑。
//   listVersion: number   變動時重新載入（放進 effect 相依即可）。App 在分享加入後、
//                         離開閱讀頁、閱讀進度存好、再次切到本分頁時加一。
//   onOpen(id): void      開啟閱讀頁。
// 外層 TabPanel 就是捲動容器，這裡不要再包捲動區，也不要用 <main>（整個 App 只有閱讀頁有 main）。
// 第一次切到這個分頁才掛載，之後切走不卸載（狀態會保留）。子元件放在 screens/reading-list/。
// 可用的共用件：../components/CardFrame、ScreenTitle；@/next/components/FeedSkeleton（骨架）、WakingNotice（喚醒提示，
// 搭配 ../../useSlow.js 的 4 秒判斷）。
import ScreenTitle from "../components/ScreenTitle";

export default function ReadingListScreen() {
  return (
    <>
      <ScreenTitle title="深讀" />
      <p className="m-0 px-4 text-sm text-muted-foreground">這個畫面還在搬遷中。</p>
    </>
  );
}
