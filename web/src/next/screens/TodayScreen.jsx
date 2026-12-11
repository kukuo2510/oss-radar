import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { Button } from "@/next/components/ui/button";
import FeedCard from "../components/FeedCard";
import FeedSection from "../components/FeedSection";
import FeedSkeleton from "../components/FeedSkeleton";
import RecCard from "../components/RecCard";
import ScreenHeader from "../components/ScreenHeader";
import Segmented from "../components/Segmented";
import WakingNotice from "../components/WakingNotice";
import { MODELS, POSTS, RECS, REPOS } from "../data/feed";
import { TODAY_PAPERS } from "../data/papers";
import useFeedback from "../hooks/useFeedback";
import useDemoLoad from "../hooks/useDemoLoad";

const FILTERS = [
  { key: "all", label: "全部" },
  { key: "paper", label: "論文" },
  { key: "repo", label: "專案" },
  { key: "model", label: "模型" },
  { key: "article", label: "文章" },
  { key: "post", label: "貼文" },
];

export default function TodayScreen({ queue, onAdd }) {
  const [filter, setFilter] = useState("all");
  const { phase, wake } = useDemoLoad();
  const { liked, skipped, toggleLike, skip } = useFeedback();
  const show = (key) => filter === "all" || filter === key;
  const added = new Set(queue.map((it) => it.paperId));

  const recs = RECS.filter((r) => show(r.type) && !skipped[r.id]);

  return (
    <>
      <ScreenHeader
        eyebrow="原型 · 全部是假資料"
        title="今日雷達"
        action={
          <Button variant="outline" className="h-11" onClick={wake}>
            示範喚醒
          </Button>
        }
      />
      <div className="flex flex-col gap-6 px-4 pb-8">
        <Segmented label="來源篩選" options={FILTERS} value={filter} onChange={setFilter} />

        {phase === "waking" && <WakingNotice />}
        {phase !== "ready" && <FeedSkeleton />}

        {phase === "ready" && (
          <>
            {recs.length > 0 && (
              <FeedSection title="為你推薦" note="依你的按讚調整">
                {recs.map((r) => (
                  <RecCard key={r.id} item={r} liked={!!liked[r.id]} onLike={() => toggleLike(r.id)} onSkip={() => skip(r.id)} />
                ))}
              </FeedSection>
            )}
            {show("repo") && (
              <FeedSection title="GitHub 熱門">
                {REPOS.map((r) => (
                  <FeedCard key={r.id} {...r} />
                ))}
              </FeedSection>
            )}
            {show("post") && (
              <FeedSection title="X 貼文" note="示意：後端尚未支援">
                {POSTS.map((p) => (
                  <FeedCard key={p.id} {...p} />
                ))}
              </FeedSection>
            )}
            {show("paper") && (
              <FeedSection title="今日論文">
                {TODAY_PAPERS.map((p) => (
                  <FeedCard key={p.id} meta={p.authors} title={p.titleZh} url={p.url} comment={p.comment}>
                    <Button className="mt-3 h-11 w-full" disabled={added.has(p.id)} onClick={() => onAdd(p)}>
                      {added.has(p.id) ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
                      {added.has(p.id) ? "已加入深讀" : "加入深讀"}
                    </Button>
                  </FeedCard>
                ))}
              </FeedSection>
            )}
            {show("model") && (
              <FeedSection title="熱門模型">
                {MODELS.map((m) => (
                  <FeedCard key={m.id} {...m} />
                ))}
              </FeedSection>
            )}
          </>
        )}
      </div>
    </>
  );
}
