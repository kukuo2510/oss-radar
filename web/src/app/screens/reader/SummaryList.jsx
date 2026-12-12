import { ArrowUp } from "lucide-react";
import { motion } from "motion/react";
import MathText from "./MathText";

// 重點整理：AI 模型依原文整理的一句話＋幾個重點，每點附上依據的原文段落；點重點跳到那段。
export default function SummaryList({ summary, onJump }) {
  if (!summary?.key_points?.length) return null;
  return (
    <section className="r-summary" aria-label="重點整理">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="text-[13px] font-bold tracking-wide text-amber">重點整理</span>
        <span className="text-xs text-muted-foreground">AI 依原文整理，可能有誤</span>
      </div>
      {summary.one_line && (
        <p className="r-summary-line">
          <MathText>{summary.one_line}</MathText>
        </p>
      )}
      <ol className="r-summary-points">
        {summary.key_points.map((p, i) => (
          <li key={i}>
            {p.blocks?.length ? (
              <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={() => onJump(p.blocks[0])}>
                <span>
                  <MathText>{p.text}</MathText>
                </span>
                <span className="r-summary-jump">
                  看原段落
                  <ArrowUp className="size-3" aria-hidden="true" />
                </span>
              </motion.button>
            ) : (
              <span>
                <MathText>{p.text}</MathText>
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
