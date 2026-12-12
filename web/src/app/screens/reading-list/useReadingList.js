import { useCallback, useEffect, useState } from "react";
import { getReaderWorker, getReadingList } from "../../../api";
import { syncSent } from "../../hooks/useSentPapers";

// 深讀清單與翻譯站狀態的資料。
// active: 清單看得到時為 true；listVersion: 變動時重新載入。
export default function useReadingList(active, listVersion) {
  const [items, setItems] = useState([]);
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    return Promise.all([getReadingList(), getReaderWorker()])
      .then(([list, w]) => {
        setItems(list);
        syncSent(list);
        setWorker(w);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load, listVersion]);

  // 看得到清單、且有項目在處理時，每 15 秒更新一次進度；全部處理完就停，不浪費請求。
  const polling = active && items.some((it) => it.status !== "ready" && it.status !== "failed");
  useEffect(() => {
    if (!polling) return undefined;
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [polling, load]);

  // 重試、移除：成功後重新載入，失敗就把原因顯示在清單上。
  const act = useCallback(
    async (fn, id) => {
      try {
        await fn(id);
        load();
      } catch (err) {
        setError(err.message);
      }
    },
    [load]
  );

  return { items, worker, loading, error, load, act };
}
