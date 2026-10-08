"use client";

import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const REPLAY_AFTER_MS = 5000;

/**
 * A card with a short animated picture above its text. The picture plays its story (CSS, the `.ph-*`
 * rules in `globals.css`) while its panel has `data-play="true"`:
 *
 * - once, when most of the card has scrolled into view,
 * - and again when the pointer enters the card, at most once every five seconds.
 *
 * Each play remounts the panel (a React key), which restarts every CSS animation from the first frame.
 * Before the first play, and always under reduced motion, nothing animates and the panel shows its
 * finished picture. The picture is decorative (`aria-hidden`); the text is the content. Shared by the
 * engineering-philosophy cards and the project feature cards.
 */
export function PlayCard({
  panel,
  panelClassName,
  className,
  children,
  ...rest
}: {
  panel: ReactNode;
  panelClassName?: string;
  children: ReactNode;
} & HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);
  const [run, setRun] = useState(0); // 0 = resting; each increment restarts the animations
  const last = useRef(0);

  const play = () => {
    last.current = Date.now();
    setRun((r) => r + 1);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return; // no observer: stays on the finished picture
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          play();
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <article
      ref={ref}
      onPointerEnter={() => {
        if (run > 0 && Date.now() - last.current > REPLAY_AFTER_MS) play();
      }}
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-e1 transition-[border-color,box-shadow] duration-standard ease-enter hover:border-input hover:shadow-e2 sm:p-5",
        className,
      )}
      {...rest}
    >
      <div
        key={run}
        aria-hidden="true"
        data-play={run > 0 ? "true" : "false"}
        className={cn("ph overflow-hidden rounded-xl border border-border/60 bg-secondary/40", panelClassName ?? "h-44")}
      >
        {panel}
      </div>
      <div>{children}</div>
    </article>
  );
}
