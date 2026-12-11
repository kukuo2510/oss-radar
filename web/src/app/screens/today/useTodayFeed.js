import { useCallback, useEffect, useState } from "react";
import { getItems, getRecommendations, getTrending, recordInteraction } from "../../../api";
import itemKey from "../../components/itemKey";
import { isModel } from "./filters";

// 今日的資料（推薦、arXiv 最新、HF 熱門模型）與讚／略過。
export default function useTodayFeed() {
  const [recs, setRecs] = useState([]);
  const [papers, setPapers] = useState([]);
  const [models, setModels] = useState([]);
  const [liked, setLiked] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(() => {
    Promise.all([getRecommendations(20), getItems({ source: "arxiv", limit: 5 }), getTrending(40)])
      .then(([r, p, t]) => {
        setRecs(r);
        setPapers(p);
        setModels(t.filter(isModel).slice(0, 4));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  function reload() {
    setLoading(true);
    setError(null);
    fetchAll();
  }

  function like(item) {
    const k = itemKey(item);
    const next = !liked[k];
    setLiked((m) => ({ ...m, [k]: next }));
    // 取消讚不另外記錄：後端只認「最新一次」的 like/skip，取消時不需要寫入。
    if (next) recordInteraction(item.source, item.source_id, "like").catch(() => {});
  }

  function skip(item) {
    setRecs((list) => list.filter((it) => itemKey(it) !== itemKey(item)));
    // 盡力而為：畫面上已經移除，寫入失敗只代表這一筆不會影響下次推薦。
    recordInteraction(item.source, item.source_id, "skip").catch(() => {});
  }

  return { recs, papers, models, liked, loading, error, reload, like, skip };
}
