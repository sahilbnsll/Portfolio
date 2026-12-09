"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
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

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by topic" className="flex flex-wrap gap-2.5">
          {[{ id: "all", label: "All" }, ...topics].map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={topic === t.id}
              onClick={() => setTopic(t.id)}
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
        <ul className="divide-y divide-line border-y-2 border-frame">
          {shown.map((p) => (
            <li key={p.href}>
              <Link href={p.href} className="group grid gap-3 py-7 md:grid-cols-[9rem_1fr_9rem] md:items-baseline md:gap-8">
                <time dateTime={p.date} className="font-mono text-xs text-ink-2">
                  {p.dateLabel}
                </time>
                <span>
                  <span className="display block text-2xl transition-colors group-hover:text-accent sm:text-[1.75rem]">{p.title}</span>
                  <span className="mt-2 block max-w-2xl text-sm leading-relaxed text-ink-2">{p.description}</span>
                </span>
                <span className="font-mono text-xs text-ink-2 md:text-right">
                  <span className="block text-ink">{p.topicLabel}</span>
                  {p.meta}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
