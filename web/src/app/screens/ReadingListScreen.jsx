// 深讀清單（舊版 components/ReadingList.jsx）。資料直接呼叫 src/api.js
// （getReadingList、getReaderWorker、addReading、retryReading、archiveReading、deleteReading），不用全域 store。
// props:
//   active: boolean       清單看得到時為 true。15 秒輪詢只在 true 時跑。
//   listVersion: number   變動時重新載入（放進 effect 相依即可）。App 在分享加入後、
//                         離開閱讀頁、閱讀進度存好、再次切到本分頁時加一。
//   failedShare           分享加入失敗的 { url, error }，沒有時為 null。
//   onOpen(id): void      開啟閱讀頁。
// 外層 TabPanel 就是捲動容器，這裡不要再包捲動區，也不要用 <main>（整個 App 只有閱讀頁有 main）。
// 第一次切到這個分頁才掛載，之後切走不卸載（狀態會保留）。子元件放在 screens/reading-list/。
// 可用的共用件：../components/CardFrame、ScreenTitle；@/next/components/FeedSkeleton（骨架）、WakingNotice（喚醒提示，
// 搭配 ../../useSlow.js 的 4 秒判斷）。
import { useState } from "react";
import FeedSkeleton from "@/next/components/FeedSkeleton";
import WakingNotice from "@/next/components/WakingNotice";
import { archiveReading, deleteReading, retryReading } from "../../api";
import useSlow from "../../useSlow";
import ScreenTitle from "../components/ScreenTitle";
import AddUrlForm from "./reading-list/AddUrlForm";
import ReadingCard from "./reading-list/ReadingCard";
import StatusTabs from "./reading-list/StatusTabs";
import WorkerStatus from "./reading-list/WorkerStatus";
import { STATES, stateOf, supportsArchive } from "./reading-list/readingStatus";
import useReadingList from "./reading-list/useReadingList";

export default function ReadingListScreen({ active, listVersion, failedShare, onOpen }) {
  const { items, worker, loading, error, load, act } = useReadingList(active, listVersion);
  const [state, setState] = useState("unread");
  const slow = useSlow(loading);

  const visible = items.filter((it) => stateOf(it) === state);
  const canArchive = supportsArchive(items);
  const tabs = canArchive ? STATES : STATES.filter((s) => s.key !== "archived");
  const options = tabs.map((s) => ({ ...s, count: items.filter((it) => stateOf(it) === s.key).length }));

  // 加入成功後切到「處理中」看進度。
  function added() {
    setState("working");
    load();
  }

  // 刪掉就救不回來（譯文一起刪），先問一次。
  function confirmDelete(item) {
    const title = item.title_zh || item.title || item.url;
    if (window.confirm(`確定要刪除「${title}」嗎？翻譯好的內容也會一起刪掉。`)) act(deleteReading, item.id);
  }

  return (
    <>
      <ScreenTitle title="深讀" />
      <div className="flex flex-col gap-3 px-4 pb-8">
        <AddUrlForm onAdded={added} draft={failedShare} />
        <WorkerStatus worker={worker} />
        <StatusTabs options={options} value={state} onChange={setState} />

        {loading && (
          <>
            {slow && <WakingNotice />}
            <p className="m-0 text-center text-sm text-muted-foreground">載入中…</p>
            <FeedSkeleton />
          </>
        )}
        {error && (
          <p role="alert" className="m-0 text-center text-sm text-destructive">
            {error}
          </p>
        )}
        {!loading && visible.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">{STATES.find((s) => s.key === state).empty}</p>
        )}
        {visible.map((it) => (
          <ReadingCard
            key={it.id}
            item={it}
            onOpen={onOpen}
            onRetry={(id) => act(retryReading, id)}
            onRemove={(id) => act(deleteReading, id)}
            onDelete={confirmDelete}
            onArchive={canArchive ? (id, archived) => act((target) => archiveReading(target, archived), id) : undefined}
          />
        ))}

        <p className="m-0 pt-2 text-center text-xs text-muted-foreground">
          在 X App 按「分享」並選 OSS Radar，就能把文章丟進來。雲端翻譯站每小時會自動抓全文並翻譯。
        </p>
      </div>
    </>
  );
}
