import { useEffect, useState } from "react";
import FeedSkeleton from "@/next/components/FeedSkeleton";
import { Button } from "@/next/components/ui/button";
import { getItems, getTags } from "../../../api";
import Chip from "../../components/Chip";
import errorText from "../../components/errorText";
import FilterBar from "../../components/FilterBar";
import ItemList from "../../components/ItemList";
import StateMessage from "../../components/StateMessage";

const SOURCES = [
  { key: "", label: "全部" },
  { key: "arxiv", label: "論文" },
  { key: "github", label: "專案" },
  { key: "huggingface_models", label: "模型" },
  { key: "huggingface_datasets", label: "資料集" },
  { key: "hackernews", label: "文章" },
];

export default function BrowseAll() {
  const [tags, setTags] = useState([]);
  const [source, setSource] = useState("");
  const [tag, setTag] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0); // 按重試時加一，清單和標籤一起重抓

  useEffect(() => {
    getTags().then(setTags).catch(() => {});
  }, [attempt]);

  useEffect(() => {
    // 篩選換掉之後，上一個條件晚到的回應要丟掉。
    let stale = false;
    setLoading(true);
    setError(null);
    getItems({ source: source || undefined, tag: tag || undefined, limit: 30 })
      .then((list) => !stale && setItems(list))
      .catch((e) => !stale && setError(errorText(e)))
      .finally(() => !stale && setLoading(false));
    return () => {
      stale = true;
    };
  }, [source, tag, attempt]);

  return (
    <>
      <FilterBar label="來源篩選" options={SOURCES} value={source} onChange={setSource} />
      <div role="group" aria-label="主題篩選" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip pressed={tag === ""} onClick={() => setTag("")}>
          全部主題
        </Chip>
        {tags.map((t) => (
          <Chip key={t.tag} pressed={tag === t.tag} onClick={() => setTag(t.tag)}>
            {t.tag} <span className="font-mono text-xs">{t.count}</span>
          </Chip>
        ))}
      </div>

      {loading ? (
        <>
          <p role="status" className="m-0 text-center text-sm text-muted-foreground">
            載入中…
          </p>
          <FeedSkeleton />
        </>
      ) : error ? (
        <StateMessage tone="error" role="alert">
          <p className="m-0">載入失敗：{error}</p>
          <Button variant="outline" className="h-11" onClick={() => setAttempt((n) => n + 1)}>
            重試
          </Button>
        </StateMessage>
      ) : items.length === 0 ? (
        <StateMessage>沒有符合的項目</StateMessage>
      ) : (
        <ItemList items={items} />
      )}
    </>
  );
}
