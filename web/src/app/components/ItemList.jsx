import ItemCard from "./ItemCard";
import itemKey from "./itemKey";

// 一串精簡卡片（只看不評分的清單）。
export default function ItemList({ items }) {
  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => (
        <ItemCard key={itemKey(item)} item={item} compact />
      ))}
    </div>
  );
}
