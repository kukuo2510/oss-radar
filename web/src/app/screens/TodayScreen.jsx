// 今日（舊版 components/ForYou.jsx）。資料直接呼叫 src/api.js。
// props:
//   active: boolean  這個分頁目前看得到（沒被切走、沒被閱讀頁蓋住）。目前用不到：切回來不重抓。
// 外層 TabPanel 就是捲動容器，這裡不要再包捲動區，也不要用 <main>（整個 App 只有閱讀頁有 main）。
import { useState } from "react";
import FeedSection from "@/next/components/FeedSection";
import FeedSkeleton from "@/next/components/FeedSkeleton";
import { Button } from "@/next/components/ui/button";
import FilterBar from "../components/FilterBar";
import ItemCard from "../components/ItemCard";
import itemKey from "../components/itemKey";
import ItemList from "../components/ItemList";
import ScreenTitle from "../components/ScreenTitle";
import StateMessage from "../components/StateMessage";
import { FILTERS, MATCHES } from "./today/filters";
import useTodayFeed from "./today/useTodayFeed";

export default function TodayScreen() {
  const feed = useTodayFeed();
  const [filter, setFilter] = useState("all");

  return (
    <>
      <ScreenTitle title="今日雷達" />
      <div className="flex flex-col gap-6 px-4 pb-8">
        <TodayContent feed={feed} filter={filter} onFilter={setFilter} />
      </div>
    </>
  );
}

function TodayContent({ feed, filter, onFilter }) {
  const { recs, papers, models, liked, loading, error, reload, like, skip } = feed;

  if (loading)
    return (
      <>
        <p role="status" className="m-0 text-center text-sm text-muted-foreground">
          正在整理今天的雷達…
        </p>
        <FeedSkeleton />
      </>
    );
  if (error)
    return (
      <StateMessage tone="error">
        <p className="m-0">載入失敗：{error}</p>
        <Button variant="outline" className="h-11" onClick={reload}>
          重試
        </Button>
      </StateMessage>
    );

  const visibleRecs = recs.filter(MATCHES[filter]);
  const showPapers = filter === "all" || filter === "paper";
  const showModels = filter === "all" || filter === "model";

  return (
    <>
      <FilterBar label="來源篩選" options={FILTERS} value={filter} onChange={onFilter} />

      <FeedSection title="為你推薦" note="依你的按讚即時調整">
        {visibleRecs.length === 0 ? (
          <StateMessage>
            <p className="m-0">這個分類目前沒有推薦</p>
            <Button variant="outline" className="h-11" onClick={reload}>
              重新整理
            </Button>
          </StateMessage>
        ) : (
          visibleRecs.map((item) => (
            <ItemCard
              key={itemKey(item)}
              item={item}
              liked={!!liked[itemKey(item)]}
              onLike={() => like(item)}
              onSkip={() => skip(item)}
            />
          ))
        )}
      </FeedSection>

      {showPapers && papers.length > 0 && (
        <FeedSection title="今日論文" note="arXiv 最新">
          <ItemList items={papers} />
        </FeedSection>
      )}

      {showModels && models.length > 0 && (
        <FeedSection title="熱門模型" note="Hugging Face · 依成長率">
          <ItemList items={models} />
        </FeedSection>
      )}
    </>
  );
}
