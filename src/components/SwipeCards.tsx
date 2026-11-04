"use client";

import { animate, m, motionValue, useTransform, type MotionValue, type PanInfo } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/icon";
import ImageWithSkeleton from "@/components/ImageWithSkeleton";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { PHOTOS, type Photo } from "@/data/photos";
import { VISIBLE_BEHIND, deckPose, flyTarget, isThrow, pad2, tiltFor, wrap } from "@/lib/deck";
import { ARRIVE, ARRIVED, ARRIVE_TRANSITION, EASE_OUT_STRONG } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The hero photo deck: a loose pile of prints. Throw the top one in any direction (drag and let
 * go) and it flies off, then tucks in at the bottom, so the deck never runs out. The buttons and
 * the arrow keys do the same throw; "previous" pulls the last card back on top.
 *
 * Adapted from a card-deck carousel reference. Rules (pose, tilt, what counts as a throw) live in
 * `lib/deck.ts` and are unit-tested; the photos and their descriptions are `data/photos.ts`.
 * No autoplay: it is a hero, and moving content the visitor did not ask for needs a pause control.
 */

const SCATTER = 6; // largest tilt (degrees) of a card behind the top one
const FLY = { duration: 0.42, ease: EASE_OUT_STRONG } as const;
const SNAP_BACK = { type: "spring", stiffness: 430, damping: 34, mass: 0.3 } as const;
/** Cards this far down get their photo loaded ahead of time; the rest wait. */
const PRELOAD_DEPTH = VISIBLE_BEHIND + 1;

export default function SwipeCards({ className }: { className?: string }) {
  const n = PHOTOS.length;
  const reduce = usePrefersReducedMotion();
  const [top, setTop] = useState(0);
  const [locked, setLocked] = useState(false); // a throw is in flight
  const deckRef = useRef<HTMLDivElement>(null);
  const topRef = useRef(0);
  const lockedRef = useRef(false);
  // A press that arrives while a card is in flight is kept (the latest one) and played on landing,
  // so two quick clicks move two cards instead of one.
  const queued = useRef<"next" | "prev" | null>(null);
  const run = useRef<{ next: () => void; prev: () => void }>({ next: () => {}, prev: () => {} });
  const moved = useRef(false); // false until the first change, so the label does not animate on load
  topRef.current = top;

  // One pair of motion values per card: where its drag layer sits relative to the pile.
  const xs = useMemo(() => PHOTOS.map(() => motionValue(0)), []);
  const ys = useMemo(() => PHOTOS.map(() => motionValue(0)), []);
  const tilts = useMemo(() => PHOTOS.map((_, i) => tiltFor(i, SCATTER)), []);

  const lock = useCallback((on: boolean) => {
    lockedRef.current = on;
    setLocked(on);
    if (!on && queued.current) {
      const next = queued.current;
      queued.current = null;
      requestAnimationFrame(() => run.current[next]());
    }
  }, []);
  const width = () => deckRef.current?.offsetWidth || 196;

  // Fly the top card off in the direction it was released, then tuck it under the pile.
  const throwTop = useCallback(
    (dx = 0, dy = 0) => {
      if (n < 2) return;
      if (lockedRef.current) {
        queued.current = "next";
        return;
      }
      lock(true);
      moved.current = true;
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

  // Pull the card that was thrown last back on top, sliding in from the left.
  const pullBack = useCallback(() => {
    if (n < 2) return;
    if (lockedRef.current) {
      queued.current = "prev";
      return;
    }
    lock(true);
    moved.current = true;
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

  const photo = PHOTOS[top];

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Photos of Sahil"
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={cn(
        "flex select-none flex-col items-center rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-8 focus-visible:ring-offset-background",
        className,
      )}
    >
      {/* The pile. The top padding is where the cards behind peek out above the front one. */}
      <div className="pt-6">
        <div ref={deckRef} data-tilt="7" className="relative h-[214px] w-40 sm:h-[262px] sm:w-[196px]">
          {PHOTOS.map((p, i) => (
            <DeckCard
              key={p.src}
              photo={p}
              index={i}
              depth={wrap(i - top, n)}
              count={n}
              tilt={tilts[i]}
              x={xs[i]}
              y={ys[i]}
              locked={locked}
              reduce={reduce}
              onRelease={release}
            />
          ))}
        </div>
      </div>

      <div className="mt-3.5 flex w-40 items-center justify-between gap-1.5 sm:w-[196px]">
        <Button variant="outline" size="icon" className="size-8 shrink-0 rounded-full" aria-label="Previous photo" onClick={pullBack}>
          <Icon name="chevron_left" size={18} />
        </Button>
        <div className="min-w-0 text-center">
          <m.p
            key={photo.src}
            initial={moved.current ? ARRIVE : false}
            animate={ARRIVED}
            transition={ARRIVE_TRANSITION}
            className="truncate text-caption font-medium text-foreground"
          >
            {photo.title}
          </m.p>
          <p aria-hidden="true" className="font-mono text-micro tracking-widest text-muted-foreground">
            <span className="text-foreground">{pad2(top + 1)}</span> / {pad2(n)}
          </p>
        </div>
        <Button variant="outline" size="icon" className="size-8 shrink-0 rounded-full" aria-label="Next photo" onClick={() => throwTop()}>
          <Icon name="chevron_right" size={18} />
        </Button>
      </div>

      <p className="sr-only" aria-live="polite">
        {`Photo ${top + 1} of ${n}: ${photo.alt}`}
      </p>
    </div>
  );
}

type DeckCardProps = {
  photo: Photo;
  index: number;
  depth: number;
  count: number;
  tilt: number;
  x: MotionValue<number>;
  y: MotionValue<number>;
  locked: boolean;
  reduce: boolean;
  onRelease: (info: PanInfo) => void;
};

function DeckCard({ photo, index, depth, count, tilt, x, y, locked, reduce, onRelease }: DeckCardProps) {
  const isTop = depth === 0;
  const pose = deckPose(depth, tilt, reduce);

  // Load a card's photo shortly before it can be seen, and keep it once loaded.
  const near = depth <= PRELOAD_DEPTH;
  const [shown, setShown] = useState(near);
  useEffect(() => {
    if (near) setShown(true);
  }, [near]);

  // The drag layer leans into the throw, pivoting about its bottom edge like a hand would.
  const lean = useTransform(x, [-260, 260], [-18, 18]);

  return (
    <m.div
      initial={false}
      animate={{ y: pose.y, scale: pose.scale, rotate: pose.rotate, opacity: pose.opacity }}
      // A card tucked under the pile disappears at once, so it does not show through the cards above it.
      transition={{ duration: 0.5, ease: EASE_OUT_STRONG, opacity: { duration: depth > VISIBLE_BEHIND ? 0 : 0.3 } }}
      className="absolute inset-0"
      style={{ zIndex: count - depth }}
      aria-hidden={isTop ? undefined : true}
    >
      <m.div
        drag={isTop && !locked}
        dragMomentum={false}
        dragSnapToOrigin={false}
        onDragEnd={(_, info) => onRelease(info)}
        style={{ x, y, rotate: reduce ? 0 : lean, touchAction: isTop ? "pan-y" : "auto" }}
        className={cn(
          "relative size-full origin-bottom overflow-hidden rounded-[20px] bg-card shadow-e2 ring-1 ring-border",
          isTop ? "cursor-grab active:cursor-grabbing" : "pointer-events-none",
        )}
      >
        {shown && (
          <ImageWithSkeleton
            src={photo.src}
            alt={isTop ? photo.alt : ""}
            width={196}
            height={262}
            sizes="(min-width: 640px) 196px, 160px"
            quality={72}
            draggable={false}
            priority={index === 0}
            fetchPriority={index === 0 ? "high" : "low"}
            loading={index === 0 ? undefined : "lazy"}
            containerClassName="size-full pointer-events-none"
            className="size-full select-none object-cover"
          />
        )}
        {/* Cards further down the pile sit in shadow. */}
        <m.span
          aria-hidden="true"
          initial={false}
          animate={{ opacity: pose.shade }}
          transition={{ duration: 0.4, ease: EASE_OUT_STRONG }}
          className="pointer-events-none absolute inset-0 bg-black"
        />
      </m.div>
    </m.div>
  );
}
