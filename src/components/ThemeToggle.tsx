"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { LightPullThemeSwitcher } from "./ui/light-pull-theme-switcher";
import { useSound } from "@/hooks/useSound";

type ViewTransition = { ready: Promise<void> };
type DocumentWithViewTransition = Document & {
  startViewTransition?: (update: () => void) => ViewTransition;
};

const REVEAL_MS = 620;
const REVEAL_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Header theme control: a pull-cord light. The new theme spreads out from the bulb as a
 * growing circle (View Transitions API), like light filling the room. Browsers without
 * view transitions, and visitors who prefer reduced motion, get an instant switch.
 */
export default function ThemeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const playClick = useSound("/sounds/click.mp3", 0.25);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : undefined;

  const toggle = ({ x, y }: { x: number; y: number }) => {
    playClick();
    const next = resolvedTheme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const apply = () => {
      // Flip the class synchronously so the transition snapshots the new theme;
      // next-themes then persists it and keeps its own state in sync.
      root.classList.remove(next === "dark" ? "light" : "dark");
      root.classList.add(next);
      root.style.colorScheme = next;
      setTheme(next);
    };

    const doc = document as DocumentWithViewTransition;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!doc.startViewTransition || reduceMotion) {
      apply();
      return;
    }

    const transition = doc.startViewTransition(apply);
    transition.ready
      .then(() => {
        // Everything in percentages of the snapshot, not pixels: on scaled displays (125%
        // Windows scaling, browser zoom) the snapshot's pixel space can differ from
        // getBoundingClientRect's, which would move the circle away from the bulb.
        const w = window.innerWidth;
        const h = window.innerHeight;
        const at = `${((x / w) * 100).toFixed(3)}% ${((y / h) * 100).toFixed(3)}%`;
        // A circle's % radius is relative to sqrt(w² + h²) / sqrt(2). Grow until it covers the farthest corner.
        const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
        const radius = ((far / (Math.hypot(w, h) / Math.SQRT2)) * 100).toFixed(3);
        root.animate(
          { clipPath: [`circle(0% at ${at})`, `circle(${radius}% at ${at})`] },
          { duration: REVEAL_MS, easing: REVEAL_EASING, pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => {});
  };

  return <LightPullThemeSwitcher isDark={isDark} onToggle={toggle} className="-my-1" />;
}
