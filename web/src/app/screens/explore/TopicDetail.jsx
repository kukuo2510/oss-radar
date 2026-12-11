import { Button } from "@/next/components/ui/button";
import ItemList from "../../components/ItemList";
import StateMessage from "../../components/StateMessage";

const SOURCE_NAMES = { arxiv: "arXiv", github: "GitHub", hackernews: "Hacker News" };

function Notice({ children }) {
  return (
    <p className="m-0 rounded-lg border border-amber bg-card p-3 text-sm" role="status">
      {children}
    </p>
  );
}

// 單一主題：重新搜尋、刪除、抓取狀況提示與項目清單。
export default function TopicDetail({ topic, items, result, disabled, onSearch, onDelete }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="m-0 font-heading text-lg font-bold break-words">{topic.label}</h2>
        <span className="text-xs text-muted-foreground">
          {topic.query}
          {topic.last_fetched_at && ` · ${new Date(topic.last_fetched_at).toLocaleDateString("zh-TW")} 更新`}
        </span>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" className="h-11" disabled={disabled} onClick={onSearch}>
          重新搜尋
        </Button>
        <Button variant="outline" className="h-11 text-destructive" disabled={disabled} onClick={onDelete}>
          刪除主題
        </Button>
      </div>

      {result?.cooldown && <Notice>每個主題 10 分鐘內只抓一次，這次沒有重新抓取，顯示的是現有結果。</Notice>}
      {result?.errors?.length > 0 && (
        <Notice>部分來源抓取失敗：{result.errors.map((s) => SOURCE_NAMES[s] || s).join("、")}</Notice>
      )}

      {items?.length === 0 && <StateMessage>這個主題目前沒有項目</StateMessage>}
      {items?.length > 0 && <ItemList items={items} />}
    </section>
  );
}
