// GitHub 是星數、Hacker News 是分數、Hugging Face 是下載次數；一萬以上用「萬」顯示，比較符合中文的讀法。
export default function formatMetric(source, metric) {
  if (metric == null) return null;
  const n = metric >= 10000 ? `${Math.round(metric / 10000).toLocaleString()} 萬` : metric.toLocaleString();
  if (source === "hackernews") return `▲ ${n} 分`;
  return source === "github" ? `★ ${n}` : `↓ ${n}`;
}
