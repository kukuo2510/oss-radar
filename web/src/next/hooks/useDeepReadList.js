import { useCallback, useState } from "react";
import { toast } from "sonner";
import { INITIAL_QUEUE } from "../data/papers";

// 深讀清單（只放論文）。原型只存在記憶體裡，重整就回到起始內容。
export default function useDeepReadList() {
  const [queue, setQueue] = useState(INITIAL_QUEUE);

  const add = useCallback((paper) => {
    setQueue((list) => [{ paperId: paper.id, status: "working", progress: 0 }, ...list]);
    toast.success("已加入深讀清單", { description: `${paper.titleZh}（示意，不會真的翻譯）` });
  }, []);

  const setProgress = useCallback((paperId, progress) => {
    setQueue((list) => list.map((it) => (it.paperId === paperId ? { ...it, progress } : it)));
  }, []);

  // 貼上的網址還沒有標題，先用網址當標題。
  const addUrl = useCallback((url) => {
    setQueue((list) => [{ paperId: `url-${Date.now()}`, status: "working", progress: 0, title: url, url }, ...list]);
    toast.success("已加入深讀清單", { description: "示意，不會真的翻譯" });
  }, []);

  const retry = useCallback((paperId) => {
    setQueue((list) => list.map((it) => (it.paperId === paperId ? { ...it, status: "working", error: null } : it)));
  }, []);

  const remove = useCallback((paperId) => {
    setQueue((list) => list.filter((it) => it.paperId !== paperId));
  }, []);

  return { queue, add, addUrl, retry, remove, setProgress };
}
