import { useState } from "react";
import BrowseAll from "./BrowseAll";
import Topics from "./Topics";

const VIEWS = [
  { key: "all", label: "全部" },
  { key: "topics", label: "我的領域" },
];

export default function Browse() {
  const [view, setView] = useState("all");

  return (
    <div className="browse">
      <div className="tabbar segmented" role="tablist" aria-label="探索範圍">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            role="tab"
            aria-selected={view === v.key}
            className={`tab ${view === v.key ? "tab-active" : ""}`}
            onClick={() => setView(v.key)}
          >
            {v.label}
          </button>
        ))}
      </div>
      {view === "all" ? <BrowseAll /> : <Topics />}
    </div>
  );
}
