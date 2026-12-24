"use client";

import { soundOn } from "@/lib/sfx";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { switchTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** How far (px) the chip must be pulled before letting go switches the theme. */
const PULL_THRESHOLD = 26;
/** Pointer travel (px) below which a press counts as a click, not a pull. */
const CLICK_SLOP = 6;
/** How far a click tugs the cord before it springs back, and how long the tug takes (s). */
const TUG_DEPTH = 16;
const TUG_DOWN_S = 0.13;
/** A weighted pull chain: a quick, slightly bouncy return. */
const RETURN_SPRING = { type: "spring" as const, stiffness: 520, damping: 15, mass: 0.7 };
const HOVER_SPRING = { type: "spring" as const, stiffness: 300, damping: 24 };
/** The cord sways now and then as a hint, until the switch has been used once. */
const SWAY_EVERY_MS = 7000;
const CORD_USED_KEY = "theme-cord-used";

/** A short sound per direction (public/sounds), loaded on first use and never blocking the switch. */
function useClick(src: string) {
  const audio = useRef<HTMLAudioElement | null>(null);
  return useCallback(() => {
    if (!soundOn()) return;
    try {
      audio.current ??= new Audio(src);
      audio.current.volume = 0.45;
      audio.current.currentTime = 0;
      void audio.current.play().catch(() => {});
    } catch {
      // no audio: the switch still works
    }
  }, [src]);
}

/**
 * The theme switch: an inked chip hanging on a cord from the top of the screen, like a light pull.
 * Pull it down and let go, or click it (or press Enter / Space: the cord gives a short tug). The new
 * theme is printed over the page in halftone dots that spread from the chip (see lib/theme.ts).
 *
 * The icon and the accessible name are chosen by `dark:` classes, so they are right on first paint
 * and the switch never re-renders when the theme changes.
 */
function ThemeToggle({ className }: { className?: string }) {
  const { setTheme } = useTheme();
  const setThemeRef = useRef(setTheme);
  setThemeRef.current = setTheme;
  const reduce = useReducedMotion() ?? false;
  const chipRef = useRef<HTMLButtonElement>(null);
  const travel = useRef(0);
  const busy = useRef(false);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [armed, setArmed] = useState(false);
  // Re-keyed on every switch so the new icon turns in.
  const [swap, setSwap] = useState(0);
  const playOn = useClick("/sounds/switch-on.mp3");
  const playOff = useClick("/sounds/switch-off.mp3");

  const y = useMotionValue(0);
  const pull = useSpring(useTransform(y, [0, PULL_THRESHOLD], [0, 1], { clamp: true }), { stiffness: 380, damping: 34 });
  const ringScale = useTransform(pull, [0, 1], [0.85, 1.25]);

  const sway = useMotionValue(0);
  const idle = useRef(true);
  idle.current = !hovered && !dragging;
  useEffect(() => {
    if (reduce) return;
    try {
      if (localStorage.getItem(CORD_USED_KEY)) return;
    } catch {
      // storage blocked: still hint, it just won't be remembered
    }
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible" || !idle.current) return;
      animate(sway, [0, 3.5, -2.5, 1.2, 0], { duration: 1.6, ease: "easeInOut" });
    }, SWAY_EVERY_MS);
    return () => window.clearInterval(id);
  }, [reduce, sway]);

  const fire = () => {
    try {
      localStorage.setItem(CORD_USED_KEY, "1");
    } catch {
      // ignore
    }
    sway.set(0);
    if (!reduce) flushSync(() => setSwap((v) => v + 1));
    const next = document.documentElement.classList.contains("dark") ? "light" : "dark";
    (next === "light" ? playOn : playOff)();
    const r = chipRef.current?.getBoundingClientRect();
    switchTheme(next, (t) => setThemeRef.current(t), {
      animate: !reduce,
      origin: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined,
    });
  };

  /** Click or keyboard: a short tug, switch at the bottom of it, spring back. */
  const tug = () => {
    if (busy.current) return;
    if (reduce) return fire();
    busy.current = true;
    animate(y, TUG_DEPTH, { type: "tween", duration: TUG_DOWN_S, ease: [0.4, 0, 0.7, 1] }).then(() => animate(y, 0, RETURN_SPRING));
    window.setTimeout(fire, TUG_DOWN_S * 1000);
    window.setTimeout(() => {
      busy.current = false;
    }, 450);
  };

  return (
    // A still hit area decides hover, so the moving chip can't flicker it.
    <div
      className={cn("relative flex h-11 w-10 items-center justify-center", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <motion.div style={{ rotate: sway, transformOrigin: "50% -10rem" }}>
        <motion.div animate={{ y: hovered && !dragging ? 3 : 0 }} transition={HOVER_SPRING} className="relative">
          <motion.button
            ref={chipRef}
            type="button"
            title="Switch theme (pull or click)"
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.02, bottom: 0.5 }}
            dragMomentum={false}
            dragSnapToOrigin
            dragTransition={{ bounceStiffness: RETURN_SPRING.stiffness, bounceDamping: RETURN_SPRING.damping }}
            style={{ y }}
            onPointerDown={() => {
              travel.current = 0;
            }}
            onDragStart={() => setDragging(true)}
            onDrag={(_, info) => {
              travel.current = Math.max(travel.current, Math.abs(info.offset.y));
              setArmed(info.offset.y > PULL_THRESHOLD);
            }}
            onDragEnd={(_, info) => {
              setDragging(false);
              setArmed(false);
              if (info.offset.y > PULL_THRESHOLD) fire();
            }}
            onClick={() => {
              if (travel.current > CLICK_SLOP) return;
              tug();
            }}
            className={cn(
              "relative z-10 grid size-9 touch-none select-none place-items-center rounded-full border-2 border-frame bg-paper text-ink shadow-[2px_2px_0_rgb(var(--shade))] transition-[box-shadow,background-color] hover:bg-accent hover:text-accent-ink hover:shadow-[3px_3px_0_rgb(var(--shade))]",
              dragging ? "cursor-grabbing" : "cursor-grab",
            )}
          >
            {/* The cord, inked: runs from the chip up past the top of the screen, so it stretches as you pull. */}
            <span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 h-40 w-[2px] -translate-x-1/2 bg-gradient-to-t from-ink to-ink/20" />
            <span aria-hidden className="pointer-events-none absolute -top-[5px] left-1/2 size-2 -translate-x-1/2 rounded-full border-2 border-frame bg-accent" />
            {/* Grows in the accent as the cord nears the switch point. */}
            <motion.span aria-hidden style={{ opacity: pull, scale: ringScale }} className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-accent" />
            <span
              key={swap}
              aria-hidden
              className="relative grid size-[18px] place-items-center"
              style={swap ? { animation: "icon-turn-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both" } : undefined}
            >
              <Sun className="size-[18px] dark:hidden" strokeWidth={2.25} />
              <Moon className="hidden size-[18px] dark:block" strokeWidth={2.25} />
            </span>
            <span className="sr-only dark:hidden">Switch to dark theme</span>
            <span className="sr-only hidden dark:inline">Switch to light theme</span>
          </motion.button>
        </motion.div>
      </motion.div>

      {/* While pulled far enough: letting go now switches. */}
      <span
        aria-hidden
        className={cn(
          "comic-caption pointer-events-none absolute left-1/2 top-[calc(100%+2.2rem)] -translate-x-1/2 whitespace-nowrap !px-1.5 !py-0.5 !text-[0.7rem] transition-[opacity,transform] duration-200",
          armed ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
        )}
      >
        Let go!
      </span>
    </div>
  );
}

export default memo(ThemeToggle);
