import { ThumbsUp, X } from "lucide-react";
import { Button } from "@/next/components/ui/button";
import FeedCard from "./FeedCard";

// 推薦卡：一般動態卡片加上讚／略過。
export default function RecCard({ item, liked, onLike, onSkip }) {
  return (
    <FeedCard {...item}>
      <div className="mt-3 flex gap-2">
        <Button variant={liked ? "default" : "outline"} className="size-11" aria-label="讚" aria-pressed={liked} onClick={onLike}>
          <ThumbsUp aria-hidden="true" />
        </Button>
        <Button variant="outline" className="size-11" aria-label="略過" onClick={onSkip}>
          <X aria-hidden="true" />
        </Button>
      </div>
    </FeedCard>
  );
}
