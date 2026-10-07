"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";

/** How far (px) the bulb must be pulled before letting go switches the theme. */
const PULL_THRESHOLD = 26;

/**
 * A pull-cord light: a bulb hanging on a cord from the top of the screen. Pull it down
 * (or click it, or press Enter/Space) and it calls `onToggle` with the bulb's centre on
 * screen, so the caller can grow the new theme out of the bulb.
 *
 * Adapted from 21st.dev "LightPullThemeSwitcher". The cord stretches with the pull,
 * the glow brightens as it nears the threshold, and on release a spring snaps it back
 * with a small overshoot, like a real cord.
 */
export function LightPullThemeSwitcher({
  isDark,
  onToggle,
  className,
}: {
  /** Current theme; `undefined` before it is known (renders a neutral bulb). */
  isDark: boolean | undefined;
  onToggle: (origin: { x: number; y: number }) => void;
  className?: string;
}) {
  const bulbRef = useRef<HTMLButtonElement>(null);
  const draggedRef = useRef(false);
  const [armed, setArmed] = useState(false);

  const y = useMotionValue(0);
  // Glow and a slight stretch follow the pull, smoothed so they never jitter.
  const pull = useSpring(useTransform(y, [0, PULL_THRESHOLD], [0, 1], { clamp: true }), {
    stiffness: 420,
    damping: 32,
  });
  const glowScale = useTransform(pull, [0, 1], [0.85, 1.4]);

  const fire = () => {
    const r = bulbRef.current?.getBoundingClientRect();
    onToggle(r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: window.innerWidth - 40, y: 32 });
  };

  const label = isDark === undefined ? "Toggle theme" : isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <div className={cn("relative flex h-9 w-7 items-center justify-center", className)}>
      {/* Hover nudges the whole cord down a touch: "pull me". Kept on a wrapper so it never fights the drag. */}
      <motion.div
        whileHover={{ y: 3 }}
        transition={{ type: "spring", stiffness: 400, damping: 22 }}
        className="relative"
      >
      <motion.button
        ref={bulbRef}
        type="button"
        aria-label={label}
        title={`${label} (pull or click)`}
        drag="y"
        dragDirectionLock
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 0.55 }}
        dragTransition={{ bounceStiffness: 520, bounceDamping: 16 }}
        dragSnapToOrigin
        style={{ y }}
        whileDrag={{ cursor: "grabbing" }}
        onDragStart={() => {
          draggedRef.current = true;
        }}
        onDrag={(_, info) => setArmed(info.offset.y > PULL_THRESHOLD)}
        onDragEnd={(_, info) => {
          setArmed(false);
          if (info.offset.y > PULL_THRESHOLD) fire();
        }}
        onClick={() => {
          // A drag also ends in a click; only plain clicks and keyboard presses toggle here.
          if (draggedRef.current) {
            draggedRef.current = false;
            return;
          }
          fire();
        }}
        className="group relative z-10 size-[22px] cursor-grab touch-none select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {/* Cord: runs from the bulb up past the top of the screen, so it stretches as you pull. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[calc(100%-1px)] left-1/2 h-40 w-px -translate-x-1/2 bg-gradient-to-t from-foreground/45 to-foreground/15"
        />
        {/* Cap where the cord meets the bulb */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-[3px] left-1/2 h-[5px] w-[7px] -translate-x-1/2 rounded-t-[3px] bg-gradient-to-b from-zinc-300 to-zinc-500 dark:from-zinc-500 dark:to-zinc-700"
        />
        {/* Resting halo: the light is on */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-[7px] rounded-full bg-amber-300/60 blur-[6px] transition-opacity duration-500",
            isDark === false ? "opacity-60" : "opacity-0",
          )}
        />
        {/* Pull halo: brightens as the cord nears the switch point */}
        <motion.span
          aria-hidden="true"
          style={{ opacity: pull, scale: glowScale }}
          className={cn(
            "pointer-events-none absolute -inset-[9px] rounded-full blur-[7px]",
            isDark ? "bg-amber-200/45" : "bg-slate-400/40",
          )}
        />
        {/* Bulb */}
        <span
          aria-hidden="true"
          className={cn(
            "relative block size-full rounded-full transition-[background,box-shadow] duration-500",
            isDark === undefined && "bg-muted",
            isDark === false &&
              "bg-[radial-gradient(circle_at_38%_32%,#fffbeb_0%,#fde68a_35%,#fbbf24_70%,#f59e0b_100%)] shadow-[0_0_14px_3px_rgba(251,191,36,0.45),inset_0_-2px_3px_rgba(180,83,9,0.35)]",
            isDark === true &&
              "bg-[radial-gradient(circle_at_38%_32%,#64748b_0%,#334155_45%,#1e293b_80%,#0f172a_100%)] shadow-[0_0_0_1px_rgba(148,163,184,0.25),inset_0_-2px_3px_rgba(0,0,0,0.5)]",
          )}
        >
          {/* Glass highlight */}
          <span className="absolute left-[5px] top-[4px] h-[5px] w-[4px] rotate-[-25deg] rounded-full bg-white/70 dark:bg-white/25" />
        </span>
      </motion.button>
      </motion.div>

      {/* Hint while pulled far enough: letting go now switches */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1/2 top-[calc(100%+2.6rem)] -translate-x-1/2 whitespace-nowrap rounded-full border border-border/70 bg-background/90 px-2 py-0.5 text-[10px] font-medium text-muted-foreground shadow-sm backdrop-blur transition-[opacity,transform] duration-200",
          armed ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
        )}
      >
        Let go
      </span>
    </div>
  );
}
