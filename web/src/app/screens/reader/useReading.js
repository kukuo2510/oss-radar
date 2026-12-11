import { useEffect, useState } from "react";
import { getReading } from "../../../api";

// 載入一篇文章。App 以 id 當 key，換文章會整個重新掛載，不用在這裡清舊資料。
export default function useReading(id) {
  const [item, setItem] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getReading(id)
      .then(setItem)
      .catch((e) => setError(e.message));
  }, [id]);

  return { item, error };
}
