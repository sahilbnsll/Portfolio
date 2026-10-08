"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Blog8 } from "@/components/ui/blog8";
import PostCard from "./PostCard";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import {
  TOPICS,
  featuredPost,
  searchText,
  topicOf,
  type Post,
  type TopicId,
} from "@/lib/blog";
import { Icon } from "@/components/ui/icon";

type Filter = TopicId | "all";

/**
 * Featured post, then search and topic filters over a card grid. Filters live in the
 * URL (?topic=, ?q=) so a filtered view can be shared; "/" jumps to search.
 */
export default function BlogIndex({ posts }: { posts: Post[] }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Filter>("all");
  const inputRef = useRef<HTMLInputElement>(null);

  // Restore filters from the URL once, then keep it in step.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("topic");
    if (t && TOPICS.some((x) => x.id === t)) setTopic(t as TopicId);
    const q = params.get("q");
    if (q) setQuery(q);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (topic === "all") params.delete("topic");
    else params.set("topic", topic);
    if (query.trim()) params.set("q", query.trim());
    else params.delete("q");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `?${qs}` : window.location.pathname,
    );
  }, [topic, query]);

  // "/" focuses search, Escape clears it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const counts = useMemo(() => {
    const m = new Map<TopicId, number>();
    for (const p of posts) m.set(p.topic, (m.get(p.topic) ?? 0) + 1);
    return m;
  }, [posts]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      posts.filter(
        (p) =>
          (topic === "all" || p.topic === topic) &&
          (!q || q.split(/\s+/).every((word) => searchText(p).includes(word))),
      ),
    [posts, topic, q],
  );

  const browsing = topic === "all" && !q;
  const featured = browsing ? featuredPost(posts) : undefined;
  const grid = featured ? filtered.filter((p) => p !== featured) : filtered;
  const activeTopic =
    topic === "all" ? undefined : TOPICS.find((t) => t.id === topic);

  const summary = browsing
    ? `${posts.length} articles`
    : q
      ? `${filtered.length} ${filtered.length === 1 ? "result" : "results"} for “${query.trim()}”${activeTopic ? ` in ${activeTopic.label}` : ""}`
      : `${filtered.length} ${filtered.length === 1 ? "article" : "articles"} in ${activeTopic?.label}`;

  const reset = () => {
    setQuery("");
    setTopic("all");
  };

  return (
    <div className="flex flex-col gap-14 sm:gap-16">
      {featured && <Blog8 posts={[featured]} />}

      <section aria-labelledby="all-posts" className="flex flex-col gap-8">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="all-posts"
                className="font-serif text-2xl tracking-wide sm:text-3xl"
              >
                {browsing
                  ? "All articles"
                  : activeTopic && !q
                    ? activeTopic.label
                    : "Results"}
              </h2>
              {browsing && (
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Everything I have written, newest first.
                </p>
              )}
            </div>

            <div className="relative w-full sm:w-72">
              <label htmlFor="blog-search" className="sr-only">
                Search articles
              </label>
              <Icon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={inputRef}
                id="blog-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setQuery("");
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Search Terraform, Kubernetes, SSH..."
                autoComplete="off"
                className="h-11 w-full rounded-full border border-border/80 bg-card/70 pl-10 pr-10 text-sm text-foreground shadow-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 focus:border-foreground/30 focus:ring-4 focus:ring-foreground/5 [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Icon name="close" size={14} />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-border/80 bg-muted/60 px-1.5 font-mono text-micro text-muted-foreground sm:block">
                  /
                </kbd>
              )}
            </div>
          </div>

          {/* Topics: one tap away, with counts */}
          <div
            role="group"
            aria-label="Filter by topic"
            className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [mask-image:linear-gradient(to_right,transparent,#000_16px,#000_calc(100%-32px),transparent)] [scrollbar-width:none] sm:mx-0 sm:px-0 sm:[mask-image:linear-gradient(to_right,#000_calc(100%-32px),transparent)] [&::-webkit-scrollbar]:hidden"
          >
            {[
              { id: "all" as const, label: "All", short: "All", color: "" },
              ...TOPICS.filter((t) => counts.get(t.id)),
            ].map((t) => {
              const selected = topic === t.id;
              const count =
                t.id === "all" ? posts.length : (counts.get(t.id) ?? 0);
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setTopic(selected && t.id !== "all" ? "all" : t.id)
                  }
                  title={t.label}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-small font-medium transition-[color,background-color,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? "border-primary/40 bg-accent-soft text-accent-text shadow-sm"
                      : "border-border/70 bg-card/60 text-foreground/75 hover:border-foreground/25 hover:text-foreground",
                  )}
                >
                  {t.color && (
                    <span
                      className="size-1.5 rounded-full"
                      style={{ background: t.color }}
                      aria-hidden="true"
                    />
                  )}
                  {t.short}
                  <span
                    className={cn(
                      "text-micro tabular-nums",
                      selected
                        ? "text-accent-text/80"
                        : "text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Only says something when there is something to say */}
          <p
            aria-live="polite"
            className={cn(
              "text-sm text-muted-foreground",
              browsing && "sr-only",
            )}
          >
            {summary}
            {!browsing && (
              <>
                {" "}
                <button
                  type="button"
                  onClick={reset}
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Clear filters
                </button>
              </>
            )}
          </p>
        </div>

        {grid.length > 0 ? (
          <div className="grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {grid.map((post) => (
              <PostCard key={post.title} post={post} query={q} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="search_off"
            title={
              <>
                Nothing matches “{query.trim()}”
                {activeTopic ? ` in ${activeTopic.label}` : ""}.
              </>
            }
            action={
              <div className="flex flex-wrap gap-2">
                {TOPICS.filter((t) => counts.get(t.id))
                  .slice(0, 4)
                  .map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setTopic(t.id);
                      }}
                      className="inline-flex h-9 items-center gap-2 rounded-full border border-border/80 px-3.5 text-small text-foreground/80 transition-colors hover:border-foreground/30 hover:text-foreground"
                    >
                      <span
                        className="size-1.5 rounded-full"
                        style={{ background: topicOf({ topic: t.id }).color }}
                        aria-hidden="true"
                      />
                      {t.label}
                    </button>
                  ))}
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex h-9 items-center rounded-full px-3.5 text-small font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Show everything
                </button>
              </div>
            }
          >
            Try a tool name like Terraform or Kubernetes, or browse a topic
            instead.
          </EmptyState>
        )}
      </section>
    </div>
  );
}
