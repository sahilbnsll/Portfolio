"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Plays the picture inside it once when it comes into view, and again when pointed at (at most every six seconds). */
export default function PlayOnce({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  const last = useRef(0);
  const play = () => {
    if (performance.now() - last.current < 6000 && last.current) return;
    last.current = performance.now();
    setRun((n) => n + 1);
  };
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        play();
        io.disconnect();
      },
      { threshold: 0.5 },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} aria-hidden onPointerEnter={() => run > 0 && play()} className={className}>
      {/* a new key starts the CSS story from the top */}
      <div key={run} data-play={run ? "" : undefined} className="ph h-full">
        {children}
      </div>
    </div>
  );
}
