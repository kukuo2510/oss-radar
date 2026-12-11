// 探索：全部＋我的領域（舊版 components/Browse.jsx、BrowseAll.jsx、Topics.jsx）。資料直接呼叫 src/api.js。
// props:
//   active: boolean  這個分頁目前看得到（沒被切走、沒被閱讀頁蓋住）。
// 外層 TabPanel 就是捲動容器，這裡不要再包捲動區，也不要用 <main>（整個 App 只有閱讀頁有 main）。
// 第一次切到這個分頁才掛載，之後切走不卸載（狀態會保留）。子元件放在 screens/explore/。
// 可用的共用件：../components/CardFrame、ScreenTitle；@/next/components/FeedSkeleton（骨架）、WakingNotice（喚醒提示，
// 搭配 ../../useSlow.js 的 4 秒判斷）。
import ScreenTitle from "../components/ScreenTitle";

export default function ExploreScreen() {
  return (
    <>
      <ScreenTitle title="探索" />
      <p className="m-0 px-4 text-sm text-muted-foreground">這個畫面還在搬遷中。</p>
    </>
  );
}
