"use client";

import { useEffect, useRef } from "react";
import { readingProgress, useScrollProgress } from "@/lib/scroll-progress";

/**
 * A thin progress rule under the header for in-site articles. Progress is shown with the
 * accent (it is progress, one of the accent's three jobs). Decorative for assistive
 * technology: the scroll position already carries this information.
 */
export default function ReadingProgress({ targetId }: { targetId: string }) {
  const target = useRef<HTMLElement | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    target.current = document.getElementById(targetId);
  }, [targetId]);

  useScrollProgress(target as React.RefObject<HTMLElement>, readingProgress, bar);

  return (
    <div
      ref={bar}
      data-reading-progress
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-primary [transform:scaleX(var(--p,0))]"
    />
  );
}
