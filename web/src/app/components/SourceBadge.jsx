import { Box, Database, FileText, FolderGit2, Newspaper } from "lucide-react";

// 來源用「文字＋圖示」區分，不只靠顏色（色弱的人也分得出來）。
const SOURCES = {
  arxiv: { label: "arXiv 論文", Icon: FileText },
  github: { label: "GitHub 專案", Icon: FolderGit2 },
  huggingface_models: { label: "HF 模型", Icon: Box },
  huggingface_datasets: { label: "HF 資料集", Icon: Database },
  hackernews: { label: "HN 文章", Icon: Newspaper },
};

export default function SourceBadge({ source }) {
  const s = SOURCES[source];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-primary">
      {s && <s.Icon className="size-3.5" aria-hidden="true" />}
      {s ? s.label : source}
    </span>
  );
}
