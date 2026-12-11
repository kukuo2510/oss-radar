import { LoaderCircle } from "lucide-react";
import { Button } from "@/next/components/ui/button";
import useSlow from "../../../useSlow";
import StateMessage from "../../components/StateMessage";
import TopicAdd from "./TopicAdd";
import TopicDetail from "./TopicDetail";
import TopicList from "./TopicList";
import useTopics from "./useTopics";

const BUSY_TEXT = {
  init: "載入中…",
  load: "載入中…",
  add: "搜尋中…",
  search: "搜尋中…",
  delete: "刪除中…",
};

export default function Topics() {
  const t = useTopics();
  const slow = useSlow(t.busy !== null);
  const disabled = t.busy !== null;

  const status = t.busy && (
    <StateMessage role="status">
      <LoaderCircle className="size-5 animate-spin text-amber" aria-hidden="true" />
      <p className="m-0">{BUSY_TEXT[t.busy]}</p>
      {slow && <p className="m-0">伺服器喚醒中，第一次要等一下…</p>}
    </StateMessage>
  );
  const failure = t.error && (
    <StateMessage tone="error" role="alert">
      {t.error}
    </StateMessage>
  );

  // 主題清單還沒拿到：只顯示載入狀態，失敗時可以重試。
  if (!t.ready)
    return (
      <>
        {status}
        {failure}
        {!t.busy && (
          <Button variant="outline" className="h-11" onClick={t.reload}>
            重試
          </Button>
        )}
      </>
    );

  return (
    <>
      <TopicAdd presets={t.presets} topics={t.topics} disabled={disabled} onAdd={t.add} />
      <TopicList topics={t.topics} selectedId={t.selectedId} disabled={disabled} onSelect={t.select} />
      {status}
      {failure}
      {t.selected && (
        <TopicDetail
          topic={t.selected}
          items={t.items}
          result={t.result}
          disabled={disabled}
          onSearch={t.research}
          onDelete={t.remove}
        />
      )}
    </>
  );
}
