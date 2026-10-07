import { ArrowUpRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, isExternal, readingLabel, sourceLabel, type Post } from "@/lib/blog";

/** Date, read time and where the post lives. Spacing separates them, no dot glyphs. */
export default function PostMeta({ post, className }: { post: Post; className?: string }) {
  const reading = readingLabel(post);
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground", className)}>
      <time dateTime={post.date} className="tabular-nums">
        {formatDate(post.date)}
      </time>
      {reading && (
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3.5" aria-hidden="true" />
          {reading}
        </span>
      )}
      <span className="inline-flex items-center gap-1 rounded-full border border-border/80 px-2 py-0.5 text-[11px] font-medium text-foreground/70">
        {sourceLabel(post)}
        {isExternal(post) && <ArrowUpRight className="size-3" aria-hidden="true" />}
      </span>
    </div>
  );
}
