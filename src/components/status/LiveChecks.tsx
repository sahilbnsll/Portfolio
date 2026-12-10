"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

const CHECKS = [
  { label: "Home page", path: "/" },
  { label: "Case studies", path: "/projects" },
  { label: "Writing", path: "/blog" },
  { label: "RSS feed", path: "/feed.xml" },
  { label: "Sitemap", path: "/sitemap.xml" },
  { label: "Readership API", path: "/api/stats" },
] as const;

type Result = { state: "checking" } | { state: "up" | "down"; status: number; ms: number };

/**
 * Checks run from the visitor's own browser, right now: each page is fetched fresh (no cache) and
 * timed. What it shows is what this visitor gets, not a number someone typed in.
 */
export default function LiveChecks() {
  const [results, setResults] = useState<Result[]>(() => CHECKS.map(() => ({ state: "checking" })));
  const [at, setAt] = useState<string | null>(null);

  const run = useCallback(async () => {
    setResults(CHECKS.map(() => ({ state: "checking" })));
    await Promise.all(
      CHECKS.map(async (c, i) => {
        const t = performance.now();
        let r: Result;
        try {
          const res = await fetch(c.path, { cache: "no-store", headers: { "x-status-check": "1" } });
          await res.arrayBuffer();
          r = { state: res.ok ? "up" : "down", status: res.status, ms: Math.round(performance.now() - t) };
        } catch {
          r = { state: "down", status: 0, ms: Math.round(performance.now() - t) };
        }
        setResults((prev) => prev.map((p, j) => (j === i ? r : p)));
      }),
    );
    setAt(new Date().toLocaleTimeString());
  }, []);

  useEffect(() => {
    void run();
  }, [run]);

  const checking = results.some((r) => r.state === "checking");
  const down = results.filter((r) => r.state === "down").length;

  return (
    <div className="manga-sheet">
      <div className="manga-cell">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-frame bg-panel px-5 py-4">
          <p role="status" className="flex items-center gap-2.5 font-semibold">
            <span
              aria-hidden
              className={cn("size-3 rounded-full border-2 border-frame", checking ? "bg-paper" : down ? "bg-accent" : "bg-ok")}
            />
            {checking ? "Checking…" : down ? `${down} of ${CHECKS.length} checks failing` : `All ${CHECKS.length} checks passing`}
          </p>
          <button
            type="button"
            onClick={() => void run()}
            disabled={checking}
            className="inline-flex min-h-10 items-center gap-2 border-2 border-frame bg-paper px-3 font-mono text-xs font-semibold uppercase tracking-[0.1em] shadow-[2px_2px_0_rgb(var(--shade))] hover:bg-accent hover:text-accent-ink disabled:opacity-60"
          >
            <RotateCcw aria-hidden className="size-3.5" /> Check again
          </button>
        </div>
        <ul className="divide-y-2 divide-frame/10">
          {CHECKS.map((c, i) => {
            const r = results[i];
            return (
              <li key={c.path} className="flex items-center gap-4 px-5 py-3.5">
                {r.state === "checking" ? (
                  <Loader2 aria-hidden className="size-4 shrink-0 text-ink-2 motion-safe:animate-spin" />
                ) : r.state === "up" ? (
                  <Check aria-hidden className="size-4 shrink-0 text-ok" />
                ) : (
                  <X aria-hidden className="size-4 shrink-0 text-accent" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">{c.label}</span>{" "}
                  <code className="font-mono text-xs text-ink-2">{c.path}</code>
                </span>
                <span className="shrink-0 text-right font-mono text-xs text-ink-2">
                  {r.state === "checking" ? (
                    "…"
                  ) : (
                    <>
                      <span className={r.state === "up" ? "text-ink" : "text-accent"}>
                        {r.state === "up" ? "up" : "down"}
                        {r.status ? ` · ${r.status}` : ""}
                      </span>{" "}
                      · {r.ms} ms
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="border-t-2 border-frame/10 px-5 py-3 text-xs text-ink-2">
          {at ? `Checked from your browser at ${at}. ` : ""}Times include your own connection. The AI assistant isn&apos;t pinged:
          every check would cost a model call.
        </p>
      </div>
    </div>
  );
}
