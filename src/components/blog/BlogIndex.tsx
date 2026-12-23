"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { packPanels } from "@/lib/panels";
import { Search, X } from "lucide-react";

export type IndexPost = {
  title: string;
  description: string;
  href: string;
  date: string;
  dateLabel: string;
  topic: string;
  topicLabel: string;
  meta: string;
  haystack: string;
};

/** Topic chips plus a search box over title, description, topic and tags. */
export default function BlogIndex({ posts, topics }: { posts: IndexPost[]; topics: { id: string; label: string }[] }) {
  const [topic, setTopic] = useState("all");
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => (topic === "all" || p.topic === topic) && (!q || q.split(/\s+/).every((w) => p.haystack.includes(w))));
  }, [posts, topic, query]);

  const span = packPanels(shown.length, 2, (i) => (i % 5 === 0 ? 2 : 1));
  const [dealt, setDealt] = useState(false);

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by topic" className="flex flex-wrap gap-2.5">
          {[{ id: "all", label: "All" }, ...topics].map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={topic === t.id}
              onClick={() => {
                setTopic(t.id);
                setDealt(true);
              }}
              className="chip"
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <label htmlFor="blog-search" className="sr-only">
            Search the writing
          </label>
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <input
            id="blog-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search: terraform, kubernetes…"
            className="field pl-10 pr-10"
            maxLength={80}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-2 hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {shown.length} {shown.length === 1 ? "article" : "articles"} shown.
      </p>

      {shown.length === 0 ? (
        <div className="comic-panel screentone px-6 py-16 text-center">
          <p aria-hidden className="sfx mb-4 text-5xl">Hmm…</p>
          <p className="display text-2xl">Nothing matches that yet.</p>
          <p className="mt-2 text-ink-2">Try another word, or clear the filters.</p>
          <button
            type="button"
            className="btn-ghost mt-6"
            onClick={() => {
              setQuery("");
              setTopic("all");
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        // a manga page of posts: panels in inked gutters, a wide one every fifth
        <ul key={topic} className={cn("manga-sheet md:grid-cols-2", dealt && "deal")}>
          {shown.map((p, i) => (
            <li key={p.href} style={{ "--i": i } as React.CSSProperties} className={cn("manga-cell", span[i] === 2 && "md:col-span-2")}>
              <Link href={p.href} className="group flex h-full flex-col gap-4 p-5 transition-colors hover:bg-panel sm:p-7">
                <span className="flex flex-wrap items-center justify-between gap-3">
                  <span className="comic-caption">
                    <time dateTime={p.date}>{p.dateLabel}</time> · {p.topicLabel}
                  </span>
                  <span className="font-mono text-xs text-ink-2">{p.meta}</span>
                </span>
                <span className={cn("display block transition-colors group-hover:text-accent", span[i] === 2 ? "text-[clamp(1.7rem,3vw,2.4rem)]" : "text-2xl sm:text-[1.6rem]")}>
                  {p.title}
                </span>
                <span className="block max-w-2xl text-sm leading-relaxed text-ink-2">{p.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
