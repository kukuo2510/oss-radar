import { useEffect, useState } from "react";
import FeedSkeleton from "@/next/components/FeedSkeleton";
import { getItems, getTags } from "../../../api";
import Chip from "../../components/Chip";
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

  useEffect(() => {
    getTags().then(setTags).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    getItems({ source: source || undefined, tag: tag || undefined, limit: 30 })
      .then(setItems)
      .finally(() => setLoading(false));
  }, [source, tag]);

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
      ) : items.length === 0 ? (
        <StateMessage>沒有符合的項目</StateMessage>
      ) : (
        <ItemList items={items} />
      )}
    </>
  );
}
