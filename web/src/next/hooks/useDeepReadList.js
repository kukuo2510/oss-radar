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

  return { queue, add, setProgress };
}
