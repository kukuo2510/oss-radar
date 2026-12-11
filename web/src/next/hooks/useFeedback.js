import { useState } from "react";

// 讚與略過。原型只存在記憶體裡；正式版要送 /interactions。
export default function useFeedback() {
  const [liked, setLiked] = useState({});
  const [skipped, setSkipped] = useState({});

  return {
    liked,
    skipped,
    toggleLike: (id) => setLiked((m) => ({ ...m, [id]: !m[id] })),
    skip: (id) => setSkipped((m) => ({ ...m, [id]: true })),
  };
}
