"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { BarChart3, RefreshCw, X } from "lucide-react";

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";
import type { VisitorStats } from "@/components/ui/advanced-stats";

import { Button } from "./ui/Button";

// The dashboard (and d3) only load when the panel opens, so the header stays light on every page.
const AdvancedStats = dynamic(() => import("@/components/ui/advanced-stats"), {
  ssr: false,
  loading: () => (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="h-[22rem] animate-pulse rounded-3xl bg-muted/50 lg:col-span-2" />
      <div className="h-[22rem] animate-pulse rounded-3xl bg-muted/50" />
    </div>
  ),
});

const EMPTY: VisitorStats = {
  today: 0,
  week: 0,
  month: 0,
  pageViews: { today: 0, week: 0, month: 0 },
  days: [],
};

function formatRelativeRefresh(lastFetchedAt: number | null) {
  if (!lastFetchedAt) return "Syncing";
  const minutes = Math.floor((Date.now() - lastFetchedAt) / 60000);
  if (minutes <= 0) return "Updated just now";
  if (minutes < 60) return `Updated ${minutes}m ago`;
  return `Updated ${new Date(lastFetchedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
}

export default function VisitStats() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(null);
  const [stats, setStats] = useState<VisitorStats>(EMPTY);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const fetchStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/stats", { cache: "no-store" });
      if (!response.ok) {
        console.error("Failed to fetch stats:", response.status);
        return;
      }
      setStats((await response.json()) as VisitorStats);
      setLastFetchedAt(Date.now());
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setIsMounted(true);
    void fetchStats();
  }, [fetchStats]);

  // Refresh when opened if the numbers are more than two minutes old.
  useEffect(() => {
    if (!isOpen) return;
    if (!lastFetchedAt || Date.now() - lastFetchedAt > 2 * 60 * 1000)
      void fetchStats();
  }, [fetchStats, isOpen, lastFetchedAt]);

  // Dialog behaviour: lock scroll, focus inside, Escape closes, Tab stays inside, focus returns on close.
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const trigger = triggerRef.current;
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      trigger?.focus();
    };
  }, [isOpen]);

  const visitorsMonth =
    stats.month > 0
      ? stats.month
      : (stats.days ?? []).reduce((s, d) => s + d.visitors, 0);
  const lastUpdatedText = formatRelativeRefresh(lastFetchedAt);

  return (
    <>
      <Button
        ref={triggerRef}
        variant="ghost"
        title="View visitor stats"
        aria-label="View visitor stats"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        className="group relative h-11 overflow-hidden rounded-full border border-border/60 bg-background/70 px-2.5 text-muted-foreground shadow-[0_14px_40px_rgba(15,23,42,0.08)] backdrop-blur-md transition-[background-color,border-color,color,box-shadow] duration-300 hover:border-border hover:bg-card/85 hover:text-foreground sm:px-3"
      >
        <span className="relative inline-flex size-8 items-center justify-center rounded-full border border-foreground/10 bg-foreground text-background shadow-sm transition-transform duration-300 group-hover:scale-105">
          <BarChart3 className="size-4" />
        </span>
        <span className="relative hidden flex-col items-start leading-none sm:flex">
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Stats
          </span>
          <span className="text-sm font-semibold text-foreground">
            Visitors
          </span>
        </span>
        <span className="relative hidden min-w-20 items-center justify-center rounded-full border border-border/60 bg-background/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground md:inline-flex">
          {visitorsMonth.toLocaleString()}
        </span>
      </Button>

      {isMounted && isOpen
        ? createPortal(
            <div className="fixed inset-0 z-[2000]">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Close visitor stats"
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                style={{ animation: "fade-in-soft 0.2s ease-out both" }}
                onClick={() => setIsOpen(false)}
              />

              {/* Positioning (centring transform) and the entrance animation live on separate
                  elements, so the animation's transform cannot override the centring. */}
              <div className="fixed inset-x-2 bottom-2 z-[2001] mx-auto max-w-5xl sm:inset-x-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2">
                <div
                  ref={panelRef}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="visit-stats-title"
                  className="flex max-h-[88svh] flex-col overflow-hidden rounded-[28px] border border-border/70 bg-background text-foreground shadow-[0_40px_120px_-30px_rgba(0,0,0,0.55)]"
                  style={{
                    animation:
                      "stats-in 0.35s cubic-bezier(0.22,1,0.36,1) both",
                  }}
                >
                  <div
                    className="flex justify-center pt-2.5 sm:hidden"
                    aria-hidden="true"
                  >
                    <span className="h-1 w-12 rounded-full bg-foreground/15" />
                  </div>

                  <header className="flex items-start justify-between gap-4 border-b border-border/60 px-5 pb-4 pt-3 sm:px-7 sm:pb-5 sm:pt-6">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-400">
                          <span
                            className={cn(
                              "size-1.5 rounded-full bg-emerald-500",
                              !prefersReducedMotion && "animate-pulse",
                            )}
                          />
                          Live
                        </span>
                        <span>{lastUpdatedText}</span>
                      </div>
                      <h2
                        id="visit-stats-title"
                        className="mt-2 font-serif text-2xl tracking-wide sm:text-3xl"
                      >
                        Visitor stats
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Traffic to this site over the last{" "}
                        {stats.days?.length || 30} days, from Vercel Web
                        Analytics.
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void fetchStats()}
                        disabled={isLoading}
                        aria-label="Refresh stats"
                        title="Refresh stats"
                        className="inline-flex size-10 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                      >
                        <RefreshCw
                          className={cn(
                            "size-4",
                            isLoading &&
                              !prefersReducedMotion &&
                              "animate-spin",
                          )}
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        ref={closeRef}
                        type="button"
                        onClick={() => setIsOpen(false)}
                        aria-label="Close"
                        title="Close"
                        className="inline-flex size-10 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <X className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  </header>

                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-7">
                    <AdvancedStats stats={stats} />
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
