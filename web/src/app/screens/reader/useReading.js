import { useEffect, useState } from "react";
import { getReading } from "../../../api";
import { loadMath } from "./mathRender";

// 載入一篇文章。App 以 id 當 key，換文章會整個重新掛載，不用在這裡清舊資料。
export default function useReading(id) {
  const [item, setItem] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getReading(id)
      // 公式庫要在文章畫出來之前到位，高度才不會事後改變、讓還原的閱讀位置跑掉。
      .then(async (data) => {
        if (data.doc?.source === "arxiv") await loadMath();
        setItem(data);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  return { item, error };
}
