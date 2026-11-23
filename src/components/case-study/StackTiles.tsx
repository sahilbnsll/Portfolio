"use client";

import { useEffect, useRef, useState } from "react";
import Image from "@/components/ui/image";
import { usePlay } from "@/components/ui/play-card";
import { vars } from "@/components/projects/visual-kit";
import { toStackItems, type StackItem } from "@/lib/stack-tiles";
import { cn } from "@/lib/utils";
import "./summary.css";

/**
 * A project's stack (`detail.stackHighlights` or `tags`) as small tool tiles: the tool's logo on a
 * white plate when it has one (`getToolIcon`, via `resolveStackIcon`), otherwise its initials on the
 * accent tint, then its name as text. A long entry splits into a name and a smaller note ("Zustand" /
 * "for persistent client state", see `splitStackItem`), and the grid then gives tiles more room.
 * The tiles rise in, staggered, once, when the grid scrolls into view.
 */
/** The logo on a white plate, or the initials when there is no logo or its file fails to load. */
function Plate({ tile }: { tile: StackItem }) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // An image that failed before hydration never fires onError, so check it once on mount.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, []);

  if (tile.icon && !failed) {
    return (
      <span aria-hidden="true" className="relative size-8 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-border/60">
        <Image ref={img} src={tile.icon.url} alt="" fill sizes="32px" className="object-contain p-1.5" onError={() => setFailed(true)} />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft font-mono text-micro font-bold text-accent-text"
    >
      {tile.initials}
    </span>
  );
}

export default function StackTiles({ items }: { items: string[] }) {
  const tiles = toStackItems(items);
  // Plays once: the tiles carry text, so they are not remounted for hover replays.
  const { ref, run } = usePlay<HTMLUListElement>(0.2);
  if (tiles.length === 0) return null;
  const detailed = tiles.some((t) => t.note);

  return (
    <ul
      ref={ref}
      data-play={run > 0 ? "true" : "false"}
      data-slot="stack-tiles"
      className={cn("ph grid gap-2", detailed ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 xs:grid-cols-3 md:grid-cols-4")}
    >
      {tiles.map((t, i) => (
        <li
          key={`${i}-${t.source}`}
          data-tilt="6"
          style={vars({ "--i": Math.min(i, 12) * 0.75 })}
          className={cn(
            "cs-rise flex min-w-0 gap-2.5 rounded-xl border border-border bg-card px-2.5 py-2 shadow-e1 transition-[border-color,box-shadow] duration-standard ease-enter motion-safe:[@media(hover:hover)]:hover:border-input motion-safe:[@media(hover:hover)]:hover:shadow-e2",
            detailed ? "items-start" : "items-center",
          )}
        >
          <Plate tile={t} />
          <span className={cn("min-w-0", detailed && "pt-px")}>
            <span className="block break-words text-small font-medium leading-tight text-foreground">{t.name}</span>
            {t.note && (
              <>
                <span className="sr-only">, </span>
                <span className="mt-0.5 block break-words text-caption leading-snug text-muted-foreground">{t.note}</span>
              </>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
