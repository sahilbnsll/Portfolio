"use client";

import { useCallback, useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import dynamic from "next/dynamic";
import { BarChart3, RefreshCw } from "lucide-react";

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";
import type { VisitorStats } from "@/components/ui/advanced-stats";

import { Button } from "./ui/Button";
import { EmptyState } from "./ui/empty-state";
import { Icon } from "@/components/ui/icon";

// The dashboard (and d3) only load when the panel opens, so the header stays light on every page.
const AdvancedStats = dynamic(() => import("@/components/ui/advanced-stats"), {
  ssr: false,
  loading: () => (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="h-[22rem] rounded-3xl bg-muted/50 lg:col-span-2" />
      <div className="h-[22rem] rounded-3xl bg-muted/50" />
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
  const [isLoading, setIsLoading] = useState(false);
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(null);
  const [stats, setStats] = useState<VisitorStats>(EMPTY);
  const [failed, setFailed] = useState(false);

  const fetchStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/stats", { cache: "no-store" });
      if (!response.ok) {
        console.error("Failed to fetch stats:", response.status);
        setFailed(true);
        return;
      }
      setStats((await response.json()) as VisitorStats);
      setLastFetchedAt(Date.now());
      setFailed(false);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
      setFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  // Refresh when opened if the numbers are more than two minutes old.
  useEffect(() => {
    if (!isOpen) return;
    if (!lastFetchedAt || Date.now() - lastFetchedAt > 2 * 60 * 1000)
      void fetchStats();
  }, [fetchStats, isOpen, lastFetchedAt]);

  const visitorsMonth =
    stats.month > 0
      ? stats.month
      : (stats.days ?? []).reduce((s, d) => s + d.visitors, 0);
  const lastUpdatedText = formatRelativeRefresh(lastFetchedAt);

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
      <DialogPrimitive.Trigger asChild>
      <Button
        variant="ghost"
        title="View visitor stats"
        aria-label="View visitor stats"
        className="group relative h-11 overflow-hidden rounded-full border border-border/60 bg-background/70 px-2.5 text-muted-foreground shadow-[0_14px_40px_rgba(15,23,42,0.08)] backdrop-blur-md transition-[background-color,border-color,color,box-shadow] duration-300 hover:border-border hover:bg-card/85 hover:text-foreground sm:px-3"
      >
        <span className="relative inline-flex size-8 items-center justify-center rounded-full border border-primary/20 bg-primary text-primary-foreground shadow-sm transition-transform duration-300 group-hover:scale-105">
          <BarChart3 className="size-4" />
        </span>
        <span className="relative hidden flex-col items-start leading-none sm:flex">
          <span className="text-micro font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Stats
          </span>
          <span className="text-sm font-semibold text-foreground">
            Visitors
          </span>
        </span>
        <span className="relative hidden min-w-20 items-center justify-center rounded-full border border-border/60 bg-background/80 px-2.5 py-1 text-micro font-semibold uppercase tracking-[0.18em] text-foreground md:inline-flex">
          {visitorsMonth.toLocaleString()}
        </span>
      </Button>
      </DialogPrimitive.Trigger>

      {/* Shared dialog primitive (Radix): focus trap, Escape, scroll lock, focus return. */}
      <DialogPrimitive.Portal>
              <DialogPrimitive.Overlay
                className="fixed inset-0 z-[2000] bg-black/50 backdrop-blur-sm"
                style={{ animation: "fade-in-soft 0.2s ease-out both" }}
              />

              {/* Positioning (centring transform) and the entrance animation live on separate
                  elements, so the animation's transform cannot override the centring. */}
              <div className="fixed inset-x-2 bottom-2 z-[2001] mx-auto max-w-6xl sm:inset-x-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2">
                <DialogPrimitive.Content
                  aria-describedby="visit-stats-description"
                  className="flex max-h-[92svh] flex-col overflow-hidden rounded-[28px] border border-border/70 bg-background text-foreground shadow-[0_40px_120px_-30px_rgba(0,0,0,0.55)] sm:rounded-[32px]"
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

                  <header className="relative flex items-start justify-between gap-4 overflow-hidden border-b border-border/60 bg-gradient-to-br from-primary/[0.14] via-primary/[0.04] to-transparent px-5 pb-4 pt-3 sm:px-7 sm:pb-5 sm:pt-6">
                    <div className="relative min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2 py-0.5 font-medium text-accent-text">
                          <span
                            className={cn(
                              "size-1.5 rounded-full bg-primary",
                              !prefersReducedMotion && "animate-pulse",
                            )}
                          />
                          Live
                        </span>
                        <span>{lastUpdatedText}</span>
                      </div>
                      <DialogPrimitive.Title className="mt-2 font-serif text-3xl tracking-wide sm:text-4xl">
                        Visitor stats
                      </DialogPrimitive.Title>
                      <p id="visit-stats-description" className="mt-1 max-w-2xl text-sm text-muted-foreground">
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
                      <DialogPrimitive.Close
                        aria-label="Close"
                        title="Close"
                        className="inline-flex size-10 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Icon name="close" size={16} />
                      </DialogPrimitive.Close>
                    </div>
                  </header>

                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-7">
                    {failed && !lastFetchedAt ? (
                      <EmptyState
                        icon="cloud_off"
                        title="Stats are unavailable right now"
                        action={
                          <Button variant="outline" size="sm" onClick={() => void fetchStats()} loading={isLoading}>
                            Try again
                          </Button>
                        }
                      >
                        Vercel Web Analytics did not respond. The numbers are not zero; they just did not load.
                      </EmptyState>
                    ) : (
                      <>
                        <AdvancedStats stats={stats} />
                      </>
                    )}
                  </div>
                </DialogPrimitive.Content>
              </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
