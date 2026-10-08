"use client";

import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const REPLAY_AFTER_MS = 5000;

/**
 * The trigger behind every animated picture on the site: `run` is 0 while resting and goes up by one
 * each time the picture should play,
 *
 * - once, when `threshold` of the element has scrolled into view,
 * - and again when the pointer enters it (`onPointerEnter`), at most once every five seconds.
 *
 * Use `run` as a React `key` on the animated element and `data-play={run > 0}` on it: remounting
 * restarts every CSS animation from the first frame. Before the first play, and always under reduced
 * motion (the stylesheets switch the animations off), the element shows its finished picture.
 */
export function usePlay<T extends HTMLElement>(threshold = 0.4) {
  const ref = useRef<T>(null);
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
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  const onPointerEnter = () => {
    if (run > 0 && Date.now() - last.current > REPLAY_AFTER_MS) play();
  };

  return { ref, run, play, onPointerEnter };
}

/**
 * A decorative animated picture that plays on its own (see `usePlay`). Its children remount on every
 * play, so put only the picture inside, never links, buttons or anything a visitor can open or type
 * into. It is `aria-hidden`: the text next to it carries the content. Classes animate from CSS rules
 * of the form `.ph[data-play="true"] .<class>`.
 */
export function PlayRegion({
  className,
  children,
  threshold,
  ...rest
}: { children: ReactNode; threshold?: number } & HTMLAttributes<HTMLDivElement>) {
  const { ref, run, onPointerEnter } = usePlay<HTMLDivElement>(threshold);
  return (
    <div ref={ref} onPointerEnter={onPointerEnter} aria-hidden="true" {...rest}>
      <div key={run} data-play={run > 0 ? "true" : "false"} className={cn("ph", className)}>
        {children}
      </div>
    </div>
  );
}

/**
 * A card with a short animated picture above its text. The picture plays its story (CSS, the `.ph-*`
 * rules in `globals.css`) while its panel has `data-play="true"` (see `usePlay`). The picture is
 * decorative (`aria-hidden`); the text is the content. Shared by the engineering-philosophy cards and
 * the project feature cards.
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
  const { ref, run, onPointerEnter } = usePlay<HTMLElement>();

  return (
    <article
      ref={ref}
      onPointerEnter={onPointerEnter}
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
