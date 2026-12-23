"use client";

/**
 * The case-study index as a bookshelf: production work on one shelf, side projects on the other,
 * each project a spine with its name and the number it is known for. Pulling a spine opens the book
 * beside the shelves (between them on a phone, so it is always next to the spine that was tapped).
 *
 * Each shelf is a tab list: Tab enters it once, arrow keys walk the spines, Up and Down change
 * shelf. Every book is in the page's HTML with its link, stacked in one grid cell so the page never
 * changes height; only the open one is visible. The open book is kept in the address (#slug), so
 * coming back from a case study returns to it.
 */

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Image from "@/components/ui/image";
import "./shelf.css";

export type Book = {
  slug: string;
  name: string;
  title: string;
  figure: string;
  label: string;
  row: "production" | "side";
  category: string;
  summary: string;
  href: string;
  image?: string;
  mat?: string;
};

const ROWS = [
  { id: "production", label: "From production" },
  { id: "side", label: "Built on the side" },
] as const;
const TONES = ["ink", "paper", "accent", "tone"];
/** Spine heights as a share of the shelf, so the row reads as real books. */
const HEIGHTS = [0.92, 0.945, 0.9, 0.955, 0.93, 0.915, 0.885];

export default function Shelf({ books }: { books: Book[] }) {
  const [open, setOpen] = useState(0);
  /** Set once the reader pulls a book: the first one is simply there, later ones slide out. */
  const [pulled, setPulled] = useState(false);
  /** Books whose cover has been asked for: the open one, and any spine pointed at. */
  const [warm, setWarm] = useState<ReadonlySet<number>>(() => new Set([0]));
  const spines = useRef<(HTMLButtonElement | null)[]>([]);
  const stack = useRef<HTMLDivElement>(null);

  const warmUp = (i: number) => setWarm((w) => (w.has(i) ? w : new Set(w).add(i)));

  useEffect(() => {
    const i = books.findIndex((b) => b.slug === decodeURIComponent(location.hash.slice(1)));
    if (i <= 0) return;
    setOpen(i);
    warmUp(i);
  }, [books]);

  const pull = (i: number) => {
    if (i === open) return;
    setOpen(i);
    warmUp(i);
    setPulled(true);
    history.replaceState(null, "", `#${books[i].slug}`);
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
    const row = books.flatMap((b, k) => (b.row === books[i].row ? [k] : []));
    const other = books.flatMap((b, k) => (b.row === books[i].row ? [] : [k]));
    const at = row.indexOf(i);
    let to: number | undefined;
    if (e.key === "ArrowRight") to = row[(at + 1) % row.length];
    else if (e.key === "ArrowLeft") to = row[(at - 1 + row.length) % row.length];
    else if (e.key === "Home") to = row[0];
    else if (e.key === "End") to = row[row.length - 1];
    else if ((e.key === "ArrowDown" && books[i].row === "production") || (e.key === "ArrowUp" && books[i].row === "side"))
      to = other[Math.min(at, other.length - 1)];
    if (to === undefined) return;
    e.preventDefault();
    pull(to);
    spines.current[to]?.focus();
  };

  return (
    <div className="shelves">
      {ROWS.map((row) => {
        const row0 = books.findIndex((b) => b.row === row.id);
        // the shelf's one Tab stop: its open book, or its first
        const stop = books[open].row === row.id ? open : row0;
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
                    tabIndex={i === stop ? 0 : -1}
                    data-tone={TONES[(i * 3 + (row.id === "side" ? 1 : 0)) % 4]}
                    className="spine"
                    style={{ "--h": HEIGHTS[i % HEIGHTS.length], "--i": i - row0 } as CSSProperties}
                    onClick={() => onClick(i)}
                    onKeyDown={(e) => onKeyDown(e, i)}
                    onPointerEnter={() => warmUp(i)}
                    onFocus={() => warmUp(i)}
                  >
                    <span className="spine-no">{String(i + 1).padStart(2, "0")}</span>{" "}
                    <span className="spine-title">{b.title}</span>{" "}
                    <span className="spine-figure">{b.figure}</span>
                    <span className="sr-only"> {b.label}</span>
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
          <article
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
            <Link href={b.href} tabIndex={-1} aria-hidden className="book-cover" style={{ backgroundColor: b.mat }}>
              {b.image && warm.has(i) && (
                <Image
                  src={b.image}
                  alt=""
                  fill
                  priority={i === 0}
                  loading={i === 0 ? undefined : "eager"}
                  sizes="(min-width: 1024px) 460px, 92vw"
                  className="object-contain"
                />
              )}
              <span className="comic-caption">{b.category}</span>
            </Link>
            <p className="sfx book-figure">{b.figure}</p>
            <p className="book-label">{b.label}</p>
            <h3 className="display book-title">{b.name}</h3>
            <p className="book-summary">{b.summary}</p>
            <Link href={b.href} className="book-read">
              Read the case study
              <span className="sr-only">: {b.name}</span>
              <ArrowRight aria-hidden className="size-[1.1rem]" />
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
