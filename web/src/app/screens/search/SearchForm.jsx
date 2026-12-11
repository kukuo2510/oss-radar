import { Button } from "@/next/components/ui/button";

// 搜尋框。送出鈕不因空字串停用：空白查詢由呼叫端擋掉（和舊版相同）。
export default function SearchForm({ value, onChange, onSubmit }) {
  function submit(e) {
    e.preventDefault();
    onSubmit();
  }

  return (
    <form onSubmit={submit} className="flex gap-2" role="search">
      <label htmlFor="search-q" className="sr-only">
        搜尋關鍵字
      </label>
      <input
        id="search-q"
        type="search"
        placeholder="用自然語言描述，例如：長期記憶的 agent"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-base"
      />
      <Button type="submit" className="h-11">
        搜尋
      </Button>
    </form>
  );
}
