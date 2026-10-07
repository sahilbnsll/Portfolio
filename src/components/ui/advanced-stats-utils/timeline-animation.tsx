"use client";

import type { ReactNode, RefObject } from "react";
import { cn } from "@/lib/utils";

/**
 * Staggered entrance for dashboard tiles: each tile fades and rises in, `animationNum`
 * steps after the first. Pure CSS (`stats-in` in globals.css), so it costs nothing at
 * rest, and the global reduced-motion rule turns it off.
 *
 * `timelineRef` is accepted for API compatibility with the original component; the
 * stats panel is always on screen when it mounts, so no scroll trigger is needed.
 */
export function TimelineAnimation({
  animationNum,
  children,
  className,
  as: Tag = "div",
}: {
  animationNum: number;
  timelineRef?: RefObject<HTMLElement>;
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
}) {
  return (
    <Tag
      className={cn(className)}
      style={{ animation: `stats-in 0.55s cubic-bezier(0.22,1,0.36,1) ${animationNum * 70}ms both` }}
    >
      {children}
    </Tag>
  );
}
