// 項目的唯一鍵：不同來源的 source_id 可能撞名，要連來源一起看。
export default function itemKey(item) {
  return `${item.source}:${item.source_id}`;
}
