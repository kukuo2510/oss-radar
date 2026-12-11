// 探索：全部＋我的領域（舊版 components/Browse.jsx、BrowseAll.jsx、Topics.jsx）。資料直接呼叫 src/api.js。
// props:
//   active: boolean  這個分頁目前看得到（沒被切走、沒被閱讀頁蓋住）。目前用不到：切回來不重抓。
// 外層 TabPanel 就是捲動容器，這裡不要再包捲動區，也不要用 <main>（整個 App 只有閱讀頁有 main）。
import { useState } from "react";
import ScreenTitle from "../components/ScreenTitle";
import BrowseAll from "./explore/BrowseAll";
import Topics from "./explore/Topics";
import ViewTabs from "./explore/ViewTabs";

const VIEWS = [
  { key: "all", label: "全部" },
  { key: "topics", label: "我的領域" },
];

export default function ExploreScreen() {
  const [view, setView] = useState("all");

  return (
    <>
      <ScreenTitle title="探索" />
      <div className="flex flex-col gap-4 px-4 pb-8">
        <ViewTabs label="探索範圍" views={VIEWS} value={view} onChange={setView} />
        {/* 和舊版一樣：切換範圍會重新載入該範圍。 */}
        {view === "all" ? <BrowseAll /> : <Topics />}
      </div>
    </>
  );
}
