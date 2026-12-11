import { useState } from "react";
import { Button } from "@/next/components/ui/button";
import Chip from "../../components/Chip";

// 新增主題：點預設主題，或自己輸入英文關鍵字；兩種都會立刻搜尋。
export default function TopicAdd({ presets, topics, disabled, onAdd }) {
  const [q, setQ] = useState("");
  const added = new Set(topics.map((t) => t.query.toLowerCase()));
  const available = presets.filter((p) => !added.has(p.query.toLowerCase()));

  async function submit(e) {
    e.preventDefault();
    const query = q.trim();
    if (!query || disabled) return;
    // 失敗時保留輸入的字，方便修改後再試。
    if (await onAdd(query)) setQ("");
  }

  return (
    <section className="flex flex-col gap-3">
      <form onSubmit={submit} className="flex gap-2">
        <label htmlFor="topic-q" className="sr-only">
          主題的英文關鍵字
        </label>
        <input
          id="topic-q"
          type="text"
          autoCapitalize="none"
          placeholder="英文關鍵字，例如 robotics"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-base"
        />
        <Button type="submit" className="h-11" disabled={disabled || !q.trim()}>
          搜尋
        </Button>
      </form>
      <p className="m-0 text-xs text-muted-foreground">
        關鍵字請用英文。主題每天自動更新，新項目在下一次每日更新後也會進入「為你推薦」。
      </p>

      {available.length > 0 && (
        <div role="group" aria-label="預設主題" className="flex flex-wrap gap-2">
          {available.map((p) => (
            <Chip key={p.query} disabled={disabled} onClick={() => onAdd(p.query, p.label)}>
              + {p.label}
            </Chip>
          ))}
        </div>
      )}
    </section>
  );
}
