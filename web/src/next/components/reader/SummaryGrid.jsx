import { motion } from "motion/react";
import { ArrowDown } from "lucide-react";

// 四格整理：問題／方法／結果／限制，點一格跳到依據的原文段落。
export default function SummaryGrid({ cells, onJump }) {
  return (
    <section aria-label="四格整理" className="my-5">
      <div className="grid grid-cols-2 gap-2">
        {cells.map((c) => (
          <motion.button
            key={c.key}
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => onJump(c.block)}
            className="flex min-w-0 flex-col items-start gap-1.5 rounded-xl border bg-muted p-3 text-left text-foreground"
          >
            <span className="flex w-full items-center justify-between text-sm font-bold text-primary">
              {c.key}
              <ArrowDown className="size-3.5" aria-hidden="true" />
            </span>
            <span className="text-[13px] leading-relaxed">{c.text}</span>
          </motion.button>
        ))}
      </div>
      <p className="m-0 mt-2 text-xs text-muted-foreground">AI 依原文整理，可能有誤；點一格看原段落。</p>
    </section>
  );
}
