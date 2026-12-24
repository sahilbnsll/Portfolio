"use client";

/**
 * The essays as a bookshelf: platforms on one shelf, pipelines, security and AI on the other, each
 * essay a spine with a short name and its reading time. Pulling a spine opens the book beside the
 * shelves (between them on a phone, so it is always next to the spine that was tapped). Searching or
 * picking a topic fades the books that don't match and opens the first that does.
 *
 * Each shelf is a tab list: Tab enters it once, arrow keys walk the spines, Up and Down change
 * shelf. Every book is in the page's HTML with its link, stacked in one grid cell so the page never
 * changes height; only the open one is visible. The open book is kept in the address (#slug), so
 * coming back from an essay returns to it.
 */

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import "./shelf.css";

export type Book = {
  slug: string;
  title: string;
  /** short name, for the spine */
  spine: string;
  minutes?: number;
  row: "top" | "bottom";
  topic: string;
  topicLabel: string;
  icon: ReactNode;
  date: string;
  dateLabel: string;
  /** "Also on Medium" and the like */
  source: string;
  description: string;
  haystack: string;
  href: string;
};

const ROWS = [
  { id: "top", label: "Platforms and data" },
  { id: "bottom", label: "Pipelines, security and AI" },
] as const;
const TONES = ["ink", "paper", "accent", "tone"];
/** Spine heights as a share of the shelf, so the row reads as real books. */
const HEIGHTS = [0.92, 0.945, 0.9, 0.955, 0.93, 0.915, 0.885];

export default function Shelf({ books, topics, start }: { books: Book[]; topics: { id: string; label: string }[]; start: number }) {
  const [open, setOpen] = useState(start);
  const [topic, setTopic] = useState("all");
  const [query, setQuery] = useState("");
  /** Set once the reader pulls a book: the first one is simply there, later ones slide out. */
  const [pulled, setPulled] = useState(false);
  const spines = useRef<(HTMLButtonElement | null)[]>([]);
  const stack = useRef<HTMLDivElement>(null);

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const fits = (b: Book, t = topic, w = words) => (t === "all" || b.topic === t) && w.every((x) => b.haystack.includes(x));
  const found = books.filter((b) => fits(b)).length;

  useEffect(() => {
    const i = books.findIndex((b) => b.slug === decodeURIComponent(location.hash.slice(1)));
    if (i >= 0) setOpen(i);
  }, [books]);

  const pull = (i: number) => {
    if (i === open) return;
    setOpen(i);
    setPulled(true);
    history.replaceState(history.state, "", `#${books[i].slug}`);
  };
  /** Keep the open book if it still fits; otherwise pull the newest one that does. */
  const narrow = (t: string, q: string) => {
    setTopic(t);
    setQuery(q);
    const w = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (fits(books[open], t, w)) return;
    const first = books
      .map((b, i) => ({ b, i }))
      .filter(({ b }) => fits(b, t, w))
      .sort((x, y) => y.b.date.localeCompare(x.b.date))[0];
    if (first) pull(first.i);
  };

  const onClick = (i: number) => {
    pull(i);
    // on one column the book may be past the edge of the screen: bring it in, moving as little as possible
    if (matchMedia("(max-width: 1023px)").matches) {
      const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
      stack.current?.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" });
    }
  };

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const row = books.flatMap((b, k) => (b.row === books[i].row && fits(b) ? [k] : []));
    const other = books.flatMap((b, k) => (b.row !== books[i].row && fits(b) ? [k] : []));
    const at = row.indexOf(i);
    let to: number | undefined;
    if (e.key === "ArrowRight") to = row[(at + 1) % row.length];
    else if (e.key === "ArrowLeft") to = row[(at - 1 + row.length) % row.length];
    else if (e.key === "Home") to = row[0];
    else if (e.key === "End") to = row[row.length - 1];
    else if ((e.key === "ArrowDown" && books[i].row === "top") || (e.key === "ArrowUp" && books[i].row === "bottom"))
      to = other[Math.min(at, other.length - 1)];
    if (to === undefined) return;
    e.preventDefault();
    pull(to);
    spines.current[to]?.focus();
  };

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by topic" className="flex flex-wrap gap-2.5">
          {[{ id: "all", label: "All" }, ...topics].map((t) => (
            <button key={t.id} type="button" aria-pressed={topic === t.id} onClick={() => narrow(t.id, query)} className="chip">
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72 lg:shrink-0">
          <label htmlFor="blog-search" className="sr-only">
            Search the writing
          </label>
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <input
            id="blog-search"
            type="search"
            value={query}
            onChange={(e) => narrow(topic, e.target.value)}
            placeholder="Search: terraform, kubernetes…"
            className="field pl-10 pr-10"
            maxLength={80}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => narrow(topic, "")}
              className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-2 hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>
      </div>
      <p role="status" className={found ? "sr-only" : "mb-6 font-medium"}>
        {found ? `${found} of ${books.length} essays` : "Nothing on the shelf matches that. "}
        {!found && (
          <button
            type="button"
            onClick={() => narrow("all", "")}
            className="min-h-9 font-semibold underline decoration-accent decoration-2 underline-offset-4"
          >
            Show all of them
          </button>
        )}
      </p>
      <div className="shelves">
        {ROWS.map((row) => {
          const row0 = books.findIndex((b) => b.row === row.id);
          const first = books.findIndex((b) => b.row === row.id && fits(b));
          // the shelf's one Tab stop: its open book, or its first
          const stop = books[open].row === row.id && fits(books[open]) ? open : first;
          return (
            <div key={row.id} className={`shelf shelf-${row.id}`}>
              <p id={`shelf-${row.id}`} className="shelf-label">
                {row.label}
              </p>
              <div role="tablist" aria-labelledby={`shelf-${row.id}`} className="shelf-row">
                {books.map((b, i) =>
                  b.row !== row.id ? null : (
                    <button
                      key={b.slug}
                      ref={(el) => {
                        spines.current[i] = el;
                      }}
                      type="button"
                      role="tab"
                      id={`spine-${b.slug}`}
                      aria-controls={`book-${b.slug}`}
                      aria-selected={i === open}
                      aria-label={b.title}
                      disabled={!fits(b)}
                      tabIndex={i === stop ? 0 : -1}
                      data-tone={TONES[(i * 3 + (row.id === "bottom" ? 1 : 0)) % 4]}
                      className="spine"
                      style={{ "--h": HEIGHTS[i % HEIGHTS.length], "--i": i - row0 } as CSSProperties}
                      onClick={() => onClick(i)}
                      onKeyDown={(e) => onKeyDown(e, i)}
                    >
                      <span className="spine-no">{String(i + 1).padStart(2, "0")}</span> <span className="spine-title">{b.spine}</span>{" "}
                      {b.minutes && <span className="spine-figure">{b.minutes} min</span>}
                    </button>
                  ),
                )}
              </div>
              <div aria-hidden className="plank" />
            </div>
          );
        })}

        <div ref={stack} className="book-stack">
          {books.map((b, i) => (
            <div
              key={b.slug}
              role="tabpanel"
              id={`book-${b.slug}`}
              aria-labelledby={`spine-${b.slug}`}
              data-open={i === open || undefined}
              data-pulled={(i === open && pulled) || undefined}
              data-row={b.row}
              className="book"
            >
              {/* the cover is a second way into the same page, so only the button below is announced */}
              <Link href={b.href} tabIndex={-1} aria-hidden data-tone={TONES[(i * 3 + (b.row === "bottom" ? 1 : 0)) % 4]} className="book-cover">
                <span className="book-print halftone" />
                <span className="book-icon">{b.icon}</span>
                <span className="display book-cover-title">{b.title}</span>
                <span className="book-by">Sahil Bansal</span>
                {i === start && <span className="sfx book-new">New!</span>}
              </Link>
              <p className="book-meta">
                <span className="comic-caption">{b.topicLabel}</span>
                <span>
                  <time dateTime={b.date}>{b.dateLabel}</time>
                  {b.minutes && `, ${b.minutes} min`}
                </span>
                {b.source && <span>{b.source}</span>}
              </p>
              <h2 className="sr-only">{b.title}</h2>
              <p className="book-summary">{b.description}</p>
              <Link href={b.href} className="book-read">
                Read the essay
                <span className="sr-only">: {b.title}</span>
                <ArrowRight aria-hidden className="size-[1.1rem]" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
