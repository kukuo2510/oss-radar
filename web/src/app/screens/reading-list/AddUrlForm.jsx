import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/next/components/ui/button";
import { addReading } from "../../../api";

// 貼上網址加入深讀清單。X 貼文和 arXiv 論文都收，不支援的網址由後端回覆原因。
// draft 是分享加入失敗的 { url, error }：有的話展開表單並預填。
export default function AddUrlForm({ onAdded, draft }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!draft) return;
    setOpen(true);
    setUrl(draft.url);
    setError(draft.error);
  }, [draft]);

  async function submit(e) {
    e.preventDefault();
    if (!url.trim()) return;
    setError(null);
    try {
      await addReading(url.trim());
      setUrl("");
      setOpen(false);
      onAdded();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button className="h-11" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Plus aria-hidden="true" />
        貼上網址
      </Button>
      {open && (
        <form className="flex flex-wrap gap-2" onSubmit={submit}>
          <input
            type="url"
            inputMode="url"
            aria-label="文章網址"
            placeholder="X 貼文或 arXiv 論文網址"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            autoFocus
            className="h-11 min-w-0 flex-1 rounded-md border bg-card px-3 text-base"
          />
          <Button type="submit" className="h-11">
            加入
          </Button>
          {error && (
            <p role="alert" className="m-0 w-full text-sm text-destructive">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
