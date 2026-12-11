import { useCallback, useState } from "react";

// 分頁狀態。visited 記錄開過的分頁：第一次切到才掛載（不會一開站就打所有畫面的 API），
// 之後保持掛載，切回來時捲動位置和畫面狀態都還在。
export default function useTabs(initial) {
  const [tab, setTab] = useState(initial);
  const [visited, setVisited] = useState(() => new Set([tab]));

  const change = useCallback((key) => {
    setTab(key);
    setVisited((set) => (set.has(key) ? set : new Set(set).add(key)));
  }, []);

  return { tab, visited, change };
}
