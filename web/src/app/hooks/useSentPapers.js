import { useEffect, useSyncExternalStore } from "react";
import { getReadingList } from "../../api";

// 哪些論文已經在深讀清單裡。所有卡片共用一份，清單只抓一次。
let sent = new Set();
let loading = null;
const listeners = new Set();

export function arxivId(url) {
  return url?.match(/\d{4}\.\d{4,5}/)?.[0] ?? null;
}

function publish(next) {
  sent = next;
  listeners.forEach((notify) => notify());
}

export function markSent(url) {
  const id = arxivId(url);
  if (id) publish(new Set(sent).add(id));
}

// 深讀分頁每次拿到清單也會呼叫，刪除或封存後卡片上的按鈕才會恢復。
// 封存的不算：再送一次後端會幫它取消封存。
export function syncSent(list) {
  publish(new Set(list.filter((it) => !it.archived_at).map((it) => arxivId(it.url)).filter(Boolean)));
}

function load() {
  loading ??= getReadingList()
    .then(syncSent)
    // 抓不到就當作都還沒送過，重複送後端不會重複加。
    .catch(() => (loading = null));
}

function subscribe(notify) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export default function useIsSent(url) {
  const all = useSyncExternalStore(subscribe, () => sent);
  useEffect(load, []);
  return all.has(arxivId(url));
}
