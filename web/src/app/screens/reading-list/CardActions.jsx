import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import { Button } from "@/next/components/ui/button";

// 卡片右下角的按鈕。封存可以復原所以不用確認；刪除放在封存分頁裡，離平常的操作遠一步。
export default function CardActions({ item, onArchive, onDelete }) {
  const archived = Boolean(item.archived_at);
  return (
    <div className="flex shrink-0">
      {onArchive && (
        <IconButton label={archived ? "取消封存" : "封存文章"} onClick={() => onArchive(item.id, !archived)}>
          {archived ? <ArchiveRestore aria-hidden="true" /> : <Archive aria-hidden="true" />}
        </IconButton>
      )}
      {(!onArchive || archived) && (
        <IconButton label="刪除文章" onClick={() => onDelete(item)}>
          <Trash2 aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}

function IconButton({ label, onClick, children }) {
  return (
    <Button variant="ghost" className="size-11 text-muted-foreground" aria-label={label} onClick={onClick}>
      {children}
    </Button>
  );
}
