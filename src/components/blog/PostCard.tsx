import Link from "next/link";
import { cn } from "@/lib/utils";
import { hrefOf, isExternal, topicOf, type Post } from "@/lib/blog";
import PostCover from "./PostCover";
import PostMeta from "./PostMeta";

/** Wraps matches of `query` in <mark>, case-insensitively. */
export function Highlight({ text, query }: { text: string; query?: string }) {
  const q = query?.trim();
  if (!q) return <>{text}</>;
  const words = q.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(${words.join("|")})`, "ig");
  const parts = text.split(re);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded-[3px] bg-primary/20 px-0.5 text-inherit dark:bg-primary/25">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

/** The card's title link stretches over the whole card, so the card is one big target. */
export function PostLink({
  post,
  className,
  children,
}: {
  post: Post;
  className?: string;
  children: React.ReactNode;
}) {
  const cls = cn(
    "outline-none after:absolute after:inset-0 after:z-10 after:rounded-[1.25rem] focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-4 focus-visible:after:ring-offset-background",
    className,
  );
  if (isExternal(post)) {
    return (
      <a href={hrefOf(post)} target="_blank" rel="noopener noreferrer" className={cls}>
        {children}
        <span className="sr-only"> (opens on Medium in a new tab)</span>
      </a>
    );
  }
  return (
    <Link href={hrefOf(post)} className={cls}>
      {children}
    </Link>
  );
}

export function TopicLabel({ post, className }: { post: Post; className?: string }) {
  const topic = topicOf(post);
  return (
    <p className={cn("flex items-center gap-2 text-small font-medium text-foreground/70", className)}>
      <span
        className="size-2 rounded-full ring-2 ring-background"
        style={{ background: topic.color, boxShadow: `0 0 0 3px ${topic.color}26` }}
        aria-hidden="true"
      />
      {topic.label}
    </p>
  );
}

export default function PostCard({ post, query, className }: { post: Post; query?: string; className?: string }) {
  return (
    <article data-animate data-tilt="3" className={cn("group relative flex flex-col", className)}>
      <PostCover
        post={post}
        className="aspect-[16/10] transition-[box-shadow] duration-500 group-hover:shadow-[0_24px_48px_-28px_rgba(0,0,0,0.45)]"
      />
      <TopicLabel post={post} className="mt-5" />
      <h3 className="mt-2.5 text-pretty text-[1.07rem] font-semibold leading-snug tracking-[-0.01em] text-foreground">
        <PostLink
          post={post}
          className="bg-gradient-to-r from-current to-current bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:bg-[length:100%_1px]"
        >
          <Highlight text={post.title} query={query} />
        </PostLink>
      </h3>
      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
        <Highlight text={post.description} query={query} />
      </p>
      <PostMeta post={post} className="mt-auto pt-4" />
    </article>
  );
}
