"use client";

import { useCallback, useEffect, useState } from "react";

/** True once the element has come within `margin` of the screen (and stays true). */
export function useNearOnce<T extends Element>(margin = "600px") {
  const [el, setEl] = useState<T | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!el || near) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [el, margin, near]);
  return [useCallback((node: T | null) => setEl(node), []), near] as const;
}
