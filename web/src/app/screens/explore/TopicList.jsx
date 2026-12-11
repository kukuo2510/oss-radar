import Chip from "../../components/Chip";
import StateMessage from "../../components/StateMessage";

// 已訂閱的主題；點一個看它的內容。
export default function TopicList({ topics, selectedId, disabled, onSelect }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 font-heading text-lg font-bold">我的主題</h2>
      {topics.length === 0 ? (
        <StateMessage>還沒有主題，從上面挑一個開始</StateMessage>
      ) : (
        <div role="group" aria-label="我的主題" className="flex flex-wrap gap-2">
          {topics.map((t) => (
            <Chip key={t.id} pressed={selectedId === t.id} disabled={disabled} onClick={() => onSelect(t.id)}>
              {t.label} <span className="font-mono text-xs">{t.item_count}</span>
            </Chip>
          ))}
        </div>
      )}
    </section>
  );
}
