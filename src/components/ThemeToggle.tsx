"use client";

import { useTheme } from "next-themes";
import { useCallback, useRef } from "react";
import { LightPullThemeSwitcher } from "./ui/light-pull-theme-switcher";
import { useSound } from "@/hooks/useSound";
import { switchTheme } from "@/lib/theme";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * Header theme control: a pull-cord switch with Reactive Resume's sun/moon icons. Pulling or
 * clicking sweeps the new theme down over the page like a curtain (see `switchTheme`: a View
 * Transition, so the page restyles behind a still picture and the sweep never stutters).
 *
 * `toggle` stays the same function across theme changes (next-themes' setter is read from a
 * ref), so the memoised switch does not re-render on a switch: its drag cord uses framer-motion
 * layout tracking, and a re-render there measured the whole page mid-switch.
 */
export default function ThemeToggle() {
  const { setTheme } = useTheme();
  const setThemeRef = useRef(setTheme);
  setThemeRef.current = setTheme;
  const reduceMotion = usePrefersReducedMotion();

  const playOn = useSound("/sounds/switch-on.mp3", 0.5);
  const playOff = useSound("/sounds/switch-off.mp3", 0.5);

  const toggle = useCallback(() => {
    const next: "light" | "dark" = document.documentElement.classList.contains("dark") ? "light" : "dark";
    (next === "light" ? playOn : playOff)();
    switchTheme(next, (t) => setThemeRef.current(t), { animate: !reduceMotion });
    return next;
  }, [reduceMotion, playOn, playOff]);

  return <LightPullThemeSwitcher onToggle={toggle} className="-my-1" />;
}
