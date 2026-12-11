import { useState } from "react";
import AddPaper from "../components/AddPaper";
import PaperCard, { READ_DONE } from "../components/PaperCard";
import ScreenHeader from "../components/ScreenHeader";
import Segmented from "../components/Segmented";
import WorkerCard from "../components/WorkerCard";
import { PAPERS } from "../data/papers";

const STATES = [
  { key: "unread", label: "待讀", empty: "沒有待讀的論文" },
  { key: "working", label: "處理中", empty: "沒有處理中的論文" },
  { key: "done", label: "已讀", empty: "還沒有讀完的論文" },
];

function stateOf(item) {
  if (item.status !== "ready") return "working";
  return item.progress >= READ_DONE ? "done" : "unread";
}

export default function DeepReadScreen({ queue, onOpen, onAddUrl, onRetry, onRemove }) {
  const [state, setState] = useState("unread");
  const visible = queue.filter((it) => stateOf(it) === state);
  const options = STATES.map((s) => ({
    key: s.key,
    label: `${s.label} ${queue.filter((it) => stateOf(it) === s.key).length}`,
  }));

  return (
    <>
      <ScreenHeader eyebrow="只放論文" title="深讀" />
      <div className="flex flex-col gap-3 px-4 pb-8">
        <AddPaper
          onAdd={(url) => {
            onAddUrl(url);
            setState("working");
          }}
        />
        <WorkerCard />
        <Segmented label="深讀狀態" options={options} value={state} onChange={setState} />
        {visible.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">{STATES.find((s) => s.key === state).empty}</p>
        )}
        {visible.map((it) => (
          <PaperCard
            key={it.paperId}
            paper={PAPERS[it.paperId] ?? { id: it.paperId, titleZh: it.title, url: it.url }}
            item={it}
            onOpen={onOpen}
            onRetry={onRetry}
            onRemove={onRemove}
          />
        ))}
      </div>
    </>
  );
}
