import { formatDate } from "../../../components/reader/readerSettings";

// 文章開頭：來源與作者、標題、閱讀時間與翻譯資訊、警告。
export default function ArticleMeta({ doc, translation }) {
  const zhChars = Object.values(translation?.blocks || {}).reduce((n, b) => n + (b.text?.length || 0), 0);
  const minutes = Math.max(1, Math.round(zhChars / 400));
  const byline = [doc.source === "x" ? "X" : "arXiv", doc.authors?.slice(0, 2).join("、"), formatDate(doc.published_at)];

  return (
    <div className="flex flex-col gap-2.5">
      <p className="m-0 font-mono text-xs text-muted-foreground">{byline.filter(Boolean).join(" · ")}</p>
      <h1 className="font-serif text-[25px] leading-normal font-bold">{translation?.title_zh || doc.title}</h1>
      {translation?.title_zh && <p className="r-title-en">{doc.title}</p>}
      <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground [&>span]:rounded-full [&>span]:bg-muted [&>span]:px-2 [&>span]:py-0.5">
        <span>約 {minutes} 分鐘</span>
        {translation?.model && <span>機器翻譯 · {translation.model}</span>}
        {translation?.glossary && <span>術語表 {translation.glossary.length} 條</span>}
      </div>
      {doc.warnings?.map((w) => (
        <p key={w} className="m-0 rounded-md bg-muted px-3 py-2.5 text-[13px] leading-relaxed text-muted-foreground">
          {w}
        </p>
      ))}
    </div>
  );
}
