import { ThumbsUp, X } from "lucide-react";
import { Button } from "@/next/components/ui/button";
import CardFrame from "./CardFrame";
import SendToReading from "./SendToReading";
import formatMetric from "./formatMetric";
import SourceBadge from "./SourceBadge";
import SourceLink from "./SourceLink";

// 專案名稱可以任意斷行；文章標題是一般句子，不能從單字中間切開；論文標題用襯線字。
function titleStyle(source) {
  if (source === "arxiv") return "font-[family-name:var(--font-latin-serif)] font-medium break-words";
  if (source === "hackernews") return "font-semibold break-words";
  return "font-semibold break-all";
}

// 簡介：論文有中文版就顯示中文（AI 寫的，要看得出來），沒有就顯示原本的說明。
function Intro({ item }) {
  if (item.description_zh) {
    return (
      <p className="m-0 font-serif text-sm leading-7">
        <span className="mr-1.5 text-xs font-semibold text-muted-foreground">AI 簡介</span>
        {item.description_zh}
      </p>
    );
  }
  if (!item.description || item.description === item.title) return null;
  return (
    <p className="m-0 line-clamp-3 font-[family-name:var(--font-latin-serif)] text-sm text-muted-foreground">
      {item.description}
    </p>
  );
}

// 項目卡片（今日、探索、搜尋共用）。compact 不顯示說明與推薦理由，但論文例外：要看得到簡介才能決定送不送翻譯。
// 有給 onLike／onSkip 才出現評分按鈕。
export default function ItemCard({ item, compact = false, liked = false, onLike, onSkip }) {
  const metric = formatMetric(item.source, item.metric);
  const showMatch = item.basis === "personalized" && item.score != null;
  const isPaper = item.source === "arxiv";
  const showIntro = !compact || isPaper;

  return (
    <CardFrame className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <SourceBadge source={item.source} />
        {metric && <span className="font-mono">{metric}</span>}
        {showMatch && <span className="ml-auto font-mono font-medium text-amber">契合 {Math.round(item.score * 100)}%</span>}
      </div>

      <h3 className={`m-0 leading-snug ${compact ? "text-base" : "text-[17px]"} ${titleStyle(item.source)}`}>
        {item.title}
      </h3>
      <SourceLink url={item.url} />

      {showIntro && <Intro item={item} />}

      {showIntro && item.narration && (
        <div className="border-l-2 border-amber pl-3">
          <span className="text-xs font-semibold tracking-wide text-primary">推薦理由</span>
          <p className="m-0 font-serif text-sm leading-7">{item.narration}</p>
        </div>
      )}

      {isPaper && <SendToReading url={item.url} />}

      {(onLike || onSkip) && (
        <div className="mt-1 flex gap-2">
          {onLike && (
            <Button
              variant={liked ? "default" : "outline"}
              className="size-11"
              aria-label="讚"
              aria-pressed={liked}
              onClick={onLike}
            >
              <ThumbsUp aria-hidden="true" />
            </Button>
          )}
          {onSkip && (
            <Button variant="outline" className="size-11" aria-label="略過" onClick={onSkip}>
              <X aria-hidden="true" />
            </Button>
          )}
        </div>
      )}
    </CardFrame>
  );
}
