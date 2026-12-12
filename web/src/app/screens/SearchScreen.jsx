// 搜尋（舊版 components/Search.jsx）。資料直接呼叫 src/api.js。
// props:
//   active: boolean  這個分頁目前看得到（沒被切走、沒被閱讀頁蓋住）。目前用不到：切回來保留上次結果。
// 外層 TabPanel 就是捲動容器，這裡不要再包捲動區，也不要用 <main>（整個 App 只有閱讀頁有 main）。
import { useRef, useState } from "react";
import FeedSkeleton from "@/next/components/FeedSkeleton";
import { Button } from "@/next/components/ui/button";
import { search } from "../../api";
import errorText from "../components/errorText";
import ItemList from "../components/ItemList";
import ScreenTitle from "../components/ScreenTitle";
import StateMessage from "../components/StateMessage";
import SearchForm from "./search/SearchForm";

export default function SearchScreen() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState(null);
  const latest = useRef(0); // 連續送出時，只認最後一次的回應

  function runSearch() {
    if (!q.trim()) return;
    const request = ++latest.current;
    const isLatest = () => request === latest.current;
    setLoading(true);
    setSearched(true);
    setError(null);
    search(q, 20)
      .then((list) => isLatest() && setResults(list))
      .catch((e) => {
        if (!isLatest()) return;
        setResults([]); // 不留上一次查詢的結果，免得被當成這次的
        setError(errorText(e));
      })
      .finally(() => isLatest() && setLoading(false));
  }

  return (
    <>
      <ScreenTitle title="搜尋" />
      <div className="flex flex-col gap-3 px-4 pb-8">
        <SearchForm value={q} onChange={setQ} onSubmit={runSearch} />
        <p className="m-0 text-xs text-muted-foreground">語意搜尋：比對意思而不是字面，論文、專案、模型一起找。</p>

        {loading && (
          <>
            <p role="status" className="m-0 text-center text-sm text-muted-foreground">
              搜尋中…
            </p>
            <FeedSkeleton />
          </>
        )}
        {!loading && error && (
          <StateMessage tone="error" role="alert">
            <p className="m-0">搜尋失敗：{error}</p>
            <Button variant="outline" className="h-11" onClick={runSearch}>
              重試
            </Button>
          </StateMessage>
        )}
        {!loading && !error && searched && results.length === 0 && <StateMessage>找不到相關項目</StateMessage>}

        <ItemList items={results} />
      </div>
    </>
  );
}
