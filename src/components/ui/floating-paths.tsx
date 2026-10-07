"use client";

import React, { useEffect } from "react";
import { cn } from "@/lib/utils";
import { trackScrollActivity } from "@/lib/scroll-activity";

/**
 * Site-wide drifting line background.
 *
 * The sweep is plain CSS (`path-flow` in globals.css) rather than per-frame JS: each path
 * gets `pathLength="1"`, so a dash of 1 with a gap of 1 and an offset moving 0 → -1 → 0
 * draws the same "erase and redraw" sweep the framer-motion version did, with no work on
 * the main thread. It pauses while the page is scrolling (`[data-scrolling]`) and the
 * global reduced-motion rule leaves every path fully drawn and still.
 */
const PATHS = (position: number) =>
  Array.from({ length: 16 }, (_, i) => ({
    id: i,
    d: `M-${380 - i * 10 * position} -${189 + i * 12}C-${
      380 - i * 10 * position
    } -${189 + i * 12} -${312 - i * 10 * position} ${216 - i * 12} ${
      152 - i * 10 * position
    } ${343 - i * 12}C${616 - i * 10 * position} ${470 - i * 12} ${
      684 - i * 10 * position
    } ${875 - i * 12} ${684 - i * 10 * position} ${875 - i * 12}`,
    width: 0.6 + i * 0.05,
    duration: 20 + ((i * 5) % 11),
  }));

const GROUPS = [1, -1].map((position) => ({ position, paths: PATHS(position) }));

export function FloatingPathsBackground({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  useEffect(() => trackScrollActivity(), []);

  return (
    <div className={cn("relative w-full overflow-hidden [contain:strict]", className)}>
      {GROUPS.map(({ position, paths }) => (
        <div key={position} className="pointer-events-none absolute inset-0 select-none overflow-hidden">
          <svg
            className="h-full w-full text-slate-800/20 dark:text-slate-200/30"
            viewBox="0 0 696 316"
            fill="none"
            preserveAspectRatio="xMidYMid slice"
          >
            {paths.map((path) => (
              <path
                key={path.id}
                d={path.d}
                pathLength={1}
                stroke="currentColor"
                strokeWidth={path.width}
                strokeOpacity={0.07 + path.id * 0.016}
                className="floating-path"
                style={{
                  animationDuration: `${path.duration}s`,
                  // Start each line at a different point of its cycle, as if it had been running.
                  animationDelay: `-${(path.id * 1.7 + (position > 0 ? 0 : 0.85)) % path.duration}s`,
                }}
              />
            ))}
          </svg>
        </div>
      ))}
      {children}
    </div>
  );
}

export default FloatingPathsBackground;
