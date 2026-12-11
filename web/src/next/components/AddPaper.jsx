import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/next/components/ui/button";

// 貼上網址加入深讀。深讀只放論文，X 連結會擋下來並說明。
export default function AddPaper({ onAdd }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState(null);

  function submit(e) {
    e.preventDefault();
    const value = url.trim();
    if (!value) return;
    if (/\/\/(www\.)?(x|twitter)\.com\//i.test(value)) return setError("深讀只放論文，X 貼文會出現在今日");
    onAdd(value);
    setUrl("");
    setError(null);
    setOpen(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <Button className="h-11" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Plus aria-hidden="true" />
        貼上網址
      </Button>
      {open && (
        <form className="flex gap-2" onSubmit={submit}>
          <input
            type="url"
            aria-label="文章網址"
            placeholder="arXiv 論文網址"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            autoFocus
            className="h-11 min-w-0 flex-1 rounded-md border bg-card px-3 text-base"
          />
          <Button type="submit" className="h-11">
            加入
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
