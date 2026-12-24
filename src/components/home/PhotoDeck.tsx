"use client";

import { animate, motion, motionValue, useTransform, type MotionValue, type PanInfo } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "@/components/ui/image";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { PHOTOS, type Photo } from "@/data/photos";
import { VISIBLE_BEHIND, deckPose, flyTarget, isThrow, pad2, tiltFor, wrap } from "@/lib/deck";
import { cn } from "@/lib/utils";

/**
 * A loose pile of snapshots. Throw the top one in any direction (drag and let go) and it flies off,
 * then tucks in at the bottom, so the pile never runs out. The buttons and the arrow keys do the
 * same throw; "previous" pulls the last one back on top. Prints further down are still in black ink.
 *
 * The rules (pose, tilt, what counts as a throw) are in `lib/deck.ts`; the photos in `data/photos.ts`.
 */

const SCATTER = 6; // largest tilt (degrees) of a print under the top one
const EASE = [0.23, 1, 0.32, 1] as const;
const FLY = { duration: 0.42, ease: EASE } as const;
const SNAP_BACK = { type: "spring", stiffness: 430, damping: 34, mass: 0.3 } as const;

export default function PhotoDeck({ className }: { className?: string }) {
  const n = PHOTOS.length;
  const reduce = usePrefersReducedMotion();
  const [top, setTop] = useState(0);
  const [locked, setLocked] = useState(false); // a throw is in flight
  const deck = useRef<HTMLDivElement>(null);
  const topRef = useRef(0);
  const lockedRef = useRef(false);
  // a press during a throw is kept (the latest one) and played on landing, so two clicks move two prints
  const queued = useRef<"next" | "prev" | null>(null);
  const run = useRef<{ next: () => void; prev: () => void }>({ next: () => {}, prev: () => {} });
  const [moved, setMoved] = useState(false); // the count is only announced once the reader has moved it
  topRef.current = top;

  const xs = useMemo(() => PHOTOS.map(() => motionValue(0)), []);
  const ys = useMemo(() => PHOTOS.map(() => motionValue(0)), []);

  const lock = useCallback((on: boolean) => {
    lockedRef.current = on;
    setLocked(on);
    if (!on && queued.current) {
      const next = queued.current;
      queued.current = null;
      requestAnimationFrame(() => run.current[next]());
    }
  }, []);
  const width = () => deck.current?.offsetWidth || 200;

  const throwTop = useCallback(
    (dx = 0, dy = 0) => {
      if (lockedRef.current) {
        queued.current = "next";
        return;
      }
      lock(true);
      setMoved(true);
      const i = topRef.current;
      const done = () => {
        xs[i].set(0);
        ys[i].set(0);
        setTop(wrap(i + 1, n));
        lock(false);
      };
      if (reduce) return done();
      const to = flyTarget(dx, dy, width());
      animate(xs[i], to.x, FLY);
      animate(ys[i], to.y, { ...FLY, onComplete: done });
    },
    [lock, n, reduce, xs, ys],
  );

  const pullBack = useCallback(() => {
    if (lockedRef.current) {
      queued.current = "prev";
      return;
    }
    lock(true);
    setMoved(true);
    const i = wrap(topRef.current - 1, n);
    setTop(i);
    if (reduce) return lock(false);
    xs[i].set(-width() * 1.3);
    ys[i].set(-24);
    animate(xs[i], 0, FLY);
    animate(ys[i], 0, { ...FLY, onComplete: () => lock(false) });
  }, [lock, n, reduce, xs, ys]);
  run.current = { next: () => throwTop(), prev: pullBack };

  const release = (info: PanInfo) => {
    const i = topRef.current;
    const { x, y } = info.offset;
    if (isThrow(x, y, info.velocity.x / 1000, info.velocity.y / 1000, width())) throwTop(x, y);
    else {
      animate(xs[i], 0, SNAP_BACK);
      animate(ys[i], 0, SNAP_BACK);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") throwTop();
    else if (e.key === "ArrowLeft") pullBack();
    else return;
    e.preventDefault();
  };

  const button =
    "press grid size-10 shrink-0 place-items-center rounded-full border-2 border-frame bg-paper text-ink shadow-[2px_2px_0_rgb(var(--shade))] transition-colors hover:bg-accent hover:text-accent-ink";

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Photos of Sahil"
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={cn("flex w-fit select-none flex-col items-center rounded-md outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-accent", className)}
    >
      <div ref={deck} className="relative mt-9 h-[17.5rem] w-52 sm:h-[20.5rem] sm:w-60">
        {PHOTOS.map((p, i) => (
          <Print
            key={p.src}
            photo={p}
            depth={wrap(i - top, n)}
            count={n}
            tilt={tiltFor(i, SCATTER)}
            x={xs[i]}
            y={ys[i]}
            locked={locked}
            reduce={reduce}
            onRelease={release}
          />
        ))}
      </div>
      <div className="mt-6 flex w-52 items-center justify-between sm:w-60">
        <button type="button" aria-label="Previous photo" onClick={pullBack} className={button}>
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <p aria-hidden className="text-center text-sm leading-tight text-ink-2">
          <span className="block font-mono text-xs tabular-nums">
            <b className="text-ink">{pad2(top + 1)}</b> / {pad2(n)}
          </span>
          <span className="[font-family:var(--font-hand),cursive] text-base">throw it</span>
        </p>
        <button type="button" aria-label="Next photo" onClick={() => throwTop()} className={button}>
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {moved ? `Photo ${top + 1} of ${n}: ${PHOTOS[top].alt}` : ""}
      </p>
    </div>
  );
}

function Print({
  photo,
  depth,
  count,
  tilt,
  x,
  y,
  locked,
  reduce,
  onRelease,
}: {
  photo: Photo;
  depth: number;
  count: number;
  tilt: number;
  x: MotionValue<number>;
  y: MotionValue<number>;
  locked: boolean;
  reduce: boolean;
  onRelease: (info: PanInfo) => void;
}) {
  const isTop = depth === 0;
  const pose = deckPose(depth, tilt, reduce);
  // a photo loads shortly before it can be seen, and stays once loaded
  const near = depth <= VISIBLE_BEHIND;
  const [shown, setShown] = useState(near);
  useEffect(() => {
    if (near) setShown(true);
  }, [near]);
  // the print leans into the throw, pivoting about its bottom edge like a hand would
  const lean = useTransform(x, [-260, 260], [-18, 18]);

  return (
    <motion.div
      initial={false}
      animate={{ y: pose.y, scale: pose.scale, rotate: isTop && !reduce ? -2 : pose.rotate, opacity: pose.opacity }}
      transition={{ duration: 0.5, ease: EASE, opacity: { duration: depth > VISIBLE_BEHIND ? 0 : 0.3 } }}
      className="absolute inset-0"
      style={{ zIndex: count - depth }}
      aria-hidden={isTop ? undefined : true}
    >
      <motion.div
        drag={isTop && !locked}
        dragMomentum={false}
        onDragEnd={(_, info) => onRelease(info)}
        style={{ x, y, rotate: reduce ? 0 : lean, touchAction: isTop ? "pan-y" : "auto" }}
        className={cn(
          "flex size-full origin-bottom flex-col border-2 border-[#15171a] bg-[#fdfaf3] p-2.5 pb-0 shadow-[5px_5px_0_rgb(21_23_26/0.85)] dark:shadow-[5px_5px_0_#000]",
          isTop ? "cursor-grab active:cursor-grabbing" : "pointer-events-none",
        )}
      >
        <span className="pointer-events-none relative block min-h-0 flex-1 overflow-hidden bg-[#ede8dd]">
          {shown && (
            <Image
              src={photo.src}
              alt={isTop ? photo.alt : ""}
              fill
              sizes="240px"
              draggable={false}
              className={cn("object-cover transition-[filter] duration-500", !isTop && "[filter:grayscale(1)_contrast(1.2)]")}
            />
          )}
        </span>
        <span className="[font-family:var(--font-hand),cursive] block py-2 text-center text-lg leading-tight text-[#15171a]">{photo.title}</span>
      </motion.div>
    </motion.div>
  );
}
