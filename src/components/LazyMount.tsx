"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Renders `children` only once the slot comes within `rootMargin` of the viewport, so a
 * heavy below-the-fold component (pair it with `next/dynamic`) costs nothing until the
 * visitor is about to reach it. Until then the slot keeps a still, reserved size
 * (`placeholderClassName`), matching the real content so nothing shifts when it mounts.
 *
 * Opening the page on a deep link (`/#section`) mounts immediately, so the scroll to the
 * target lands on real heights.
 */
export default function LazyMount({
  children,
  placeholderClassName,
  rootMargin = "600px 0px",
}: {
  children: ReactNode;
  placeholderClassName?: string;
  rootMargin?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.location.hash || typeof IntersectionObserver === "undefined") {
      setMounted(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setMounted(true);
        io.disconnect();
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);

  if (mounted) return <>{children}</>;
  return <div ref={ref} aria-hidden="true" className={cn("w-full", placeholderClassName)} />;
}
