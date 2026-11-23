import Image from "@/components/ui/image";
import Link from "next/link";

import { Card } from "@/components/ui/card";
import PostCover from "@/components/blog/PostCover";
import PostMeta from "@/components/blog/PostMeta";
import { PostLink, TopicLabel } from "@/components/blog/PostCard";
import { cn } from "@/lib/utils";
import { hrefOf, isExternal, type Post } from "@/lib/blog";
import { Icon } from "@/components/ui/icon";

/**
 * Blog8 (shadcnblocks), adapted for this portfolio as the featured-post layout:
 * full-bleed cover on one side, the story on the other, stacked on phones.
 *
 * Changes from the original block:
 *  - imports the project's `@/components/ui/Card` (file names are case-sensitive on Vercel)
 *  - takes the site's `Post` shape instead of demo data; no placeholder images
 *  - cover art is the generated `PostCover`, not an <img>
 *  - sentence-case labels, a real button, and external links that say where they go
 */

interface Blog8Props {
  heading?: string;
  description?: string;
  posts: Post[];
  className?: string;
}

export function ReadButton({ post, className }: { post: Post; className?: string }) {
  const external = isExternal(post);
  const label = external ? "Read on Medium" : post.source === "LinkedIn" ? "Read the note" : "Read the article";
  const cls = cn(
    "relative z-20 inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-[opacity,transform] hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    className,
  );
  if (external) {
    return (
      <a href={hrefOf(post)} target="_blank" rel="noopener noreferrer" className={cls}>
        {label}
        <Icon name="arrow_outward" size={16} />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link href={hrefOf(post)} className={cls}>
        {label}
        <Icon name="arrow_forward" size={16} />
      </Link>
      {post.canonicalUrl && (
        <a
          href={post.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="relative z-20 inline-flex h-10 items-center gap-1.5 rounded-full border border-border/80 bg-background px-4 text-sm font-medium text-foreground/80 transition-colors hover:border-foreground/40 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Read on {post.source}
          <Icon name="arrow_outward" size={14} />
        </a>
      )}
    </div>
  );
}

const Blog8 = ({ heading, description, posts, className }: Blog8Props) => {
  return (
    <section className={cn("flex flex-col gap-8", className)}>
      {(heading || description) && (
        <div>
          {heading && <h2 className="text-pretty font-serif text-2xl tracking-wide sm:text-3xl">{heading}</h2>}
          {description && <p className="mt-2 max-w-2xl text-muted-foreground">{description}</p>}
        </div>
      )}

      <div className="grid gap-y-10">
        {posts.map((post) => (
          <Card
            key={post.title}
            className="group relative grid overflow-hidden rounded-[1.75rem] border-border/70 bg-card p-0 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_24px_60px_-40px_rgba(0,0,0,0.45)] transition-[border-color,box-shadow] duration-500 hover:border-foreground/15 dark:bg-card/50 md:grid-cols-[1fr_1.12fr]"
          >
            <PostCover
              post={post}
              className="aspect-[16/10] rounded-none ring-0 md:aspect-auto md:min-h-[22rem] md:border-r md:border-border/60"
            />

            <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-accent-text ring-1 ring-inset ring-primary/20">
                  Featured
                </span>
                <TopicLabel post={post} />
              </div>

              <h3 className="mt-5 text-balance font-serif text-[1.55rem] leading-[1.2] tracking-wide text-foreground lg:text-[1.75rem]">
                <PostLink
                  post={post}
                  className="bg-gradient-to-r from-current to-current bg-[length:0%_1.5px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] after:rounded-[1.75rem] group-hover:bg-[length:100%_1.5px]"
                >
                  {post.title}
                </PostLink>
              </h3>
              <p className="mt-4 max-w-[52ch] text-body leading-relaxed text-muted-foreground">{post.description}</p>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-5">
                <div className="flex items-center gap-3">
                  <Image
                    src="/img/avatar.jpg"
                    alt=""
                    width={72}
                    height={72}
                    sizes="36px"
                    className="size-9 rounded-full object-cover ring-1 ring-border"
                  />
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-medium leading-none text-foreground">Sahil Bansal</span>
                    <PostMeta post={post} />
                  </div>
                </div>
                <ReadButton post={post} />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
};

export { Blog8 };
