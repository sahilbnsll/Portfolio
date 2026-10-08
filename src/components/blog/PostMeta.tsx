"use client";

import { cn } from "@/lib/utils";
import { formatDate, isExternal, readingLabel, sourceLabel, type Post } from "@/lib/blog";
import { Icon } from "@/components/ui/icon";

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
          <Icon name="schedule" size={14} />
          {reading}
        </span>
      )}
      {post.canonicalUrl ? (
        <a
          href={post.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="relative z-20 inline-flex items-center gap-1 rounded-full border border-border/80 px-2 py-0.5 text-micro font-medium text-foreground/70 transition-colors hover:border-foreground/50 hover:bg-muted hover:text-foreground"
          title={`Read original on ${post.source}`}
        >
          {sourceLabel(post)}
          <Icon name="arrow_outward" size={11} />
        </a>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full border border-border/80 px-2 py-0.5 text-micro font-medium text-foreground/70">
          {sourceLabel(post)}
          {isExternal(post) && <Icon name="arrow_outward" size={12} />}
        </span>
      )}
    </div>
  );
}
