"use client";

import { useEffect, useRef, useState } from "react";
import { ThumbsUp } from "lucide-react";
import { sfx } from "@/lib/sfx";
import { cn } from "@/lib/utils";

/** Pages this browser has already said helped. Kept here, never sent. */
const KEY = "helped";
const said = (): string[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

/**
 * "This helped", at the end of an essay or case study. Asks the server for the total only when the
 * reader gets near it, and shows nothing when the database isn't there.
 */
export default function Helped({ path, className }: { path: string; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [n, setN] = useState<number | null>(null);
  const [mine, setMine] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setMine(said().includes(path));
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        fetch(`/api/like?path=${encodeURIComponent(path)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((j: { open?: boolean; n?: number } | null) => j?.open && setN(j.n ?? 0))
          .catch(() => {});
      },
      { rootMargin: "600px" },
    );
    if (root.current) seen.observe(root.current);
    return () => seen.disconnect();
  }, [path]);

  const say = async () => {
    if (mine) return;
    setMine(true);
    setFailed(false);
    setN((v) => (v ?? 0) + 1);
    sfx("pop");
    try {
      const res = await fetch("/api/like", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path }) });
      if (!res.ok) throw new Error();
      setN(((await res.json()) as { n: number }).n);
      try {
        localStorage.setItem(KEY, JSON.stringify([...said(), path].slice(-200)));
      } catch {
        // private mode: it still counted
      }
    } catch {
      setMine(false);
      setFailed(true);
      setN((v) => Math.max(0, (v ?? 1) - 1));
    }
  };

  return (
    <div ref={root} className={cn(n === null && "min-h-px", className)}>
      {n !== null && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <button type="button" aria-pressed={mine} onClick={say} className={cn(mine ? "btn-primary" : "btn-ghost", "gap-2")}>
            <ThumbsUp aria-hidden className={cn("size-4", mine && "fill-current")} /> This helped
          </button>
          <p role="status" className="text-sm text-ink-2">
            {failed
              ? "That didn't go through. Try again in a minute."
              : mine
                ? n > 1
                  ? `Thank you. You and ${n - 1} ${n === 2 ? "other" : "others"}.`
                  : "Thank you. You're the first."
                : n > 0
                  ? `${n} ${n === 1 ? "reader" : "readers"} said so.`
                  : "One press tells me it was worth writing."}
          </p>
        </div>
      )}
    </div>
  );
}
