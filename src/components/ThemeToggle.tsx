"use client";

import { useTheme } from "next-themes";
import {
  useEffect,
  useState,
  useRef,
  useCallback,
  type CSSProperties,
} from "react";
import { LightPullThemeSwitcher } from "./ui/light-pull-theme-switcher";
import { useSound } from "@/hooks/useSound";
import { applyThemeClass } from "@/lib/theme";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

type CurtainPhase = "idle" | "falling" | "rising";

// Reactive Resume motion settings: Quintic ease curve and 480ms cinematic duration
const EASING = "cubic-bezier(0.76, 0, 0.24, 1)";
const DURATION = 480;

// Desk & Paper design tokens: exact surface background colors of light and dark modes
const THEME_BG: Record<"light" | "dark", string> = {
  light: "#F8F7F3",
  dark: "#100F0C",
};

/**
 * Header theme control: a pull-cord switch with Reactive Resume's sun/moon icons.
 * Pulling or clicking triggers a theatrical curtain transition that sweeps down,
 * cleanly swaps the theme without color flicker, and rises back up smoothly.
 */
export default function ThemeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<CurtainPhase>("idle");
  const curtainColorRef = useRef<string>(THEME_BG.light);
  const reduceMotion = usePrefersReducedMotion();

  const playOn = useSound("/sounds/switch-on.mp3", 0.5);
  const playOff = useSound("/sounds/switch-off.mp3", 0.5);

  useEffect(() => {
    setMounted(true);
  }, []);

  const label = !mounted
    ? "Toggle theme"
    : resolvedTheme === "dark"
      ? "Switch to light theme"
      : "Switch to dark theme";

  const toggle = useCallback(() => {
    const isDark = document.documentElement.classList.contains("dark");
    const next: "light" | "dark" = isDark ? "light" : "dark";

    if (reduceMotion) {
      applyThemeClass(next);
      setTheme(next);
      (next === "light" ? playOn : playOff)();
      return next;
    }

    if (phase !== "idle") return next;

    curtainColorRef.current = THEME_BG[next];
    setPhase("falling");

    window.setTimeout(() => {
      applyThemeClass(next);
      setTheme(next);
      (next === "light" ? playOn : playOff)();

      setPhase("rising");
      window.setTimeout(() => {
        setPhase("idle");
      }, DURATION + 60);
    }, DURATION);

    return next;
  }, [phase, reduceMotion, setTheme, playOn, playOff]);

  const curtainStyle: CSSProperties = {
    position: "fixed",
    inset: 0,
    background: curtainColorRef.current,
    transformOrigin: "top",
    transform: phase === "falling" ? "scaleY(1)" : "scaleY(0)",
    transition: phase !== "idle" ? `transform ${DURATION}ms ${EASING}` : "none",
    zIndex: 9997,
    pointerEvents: "none",
    willChange: "transform",
    boxShadow:
      phase === "falling" ? "0 16px 40px -12px rgba(0, 0, 0, 0.35)" : "none",
  };

  return (
    <>
      <div aria-hidden="true" style={curtainStyle} />
      <LightPullThemeSwitcher
        label={label}
        onToggle={toggle}
        className="-my-1"
      />
    </>
  );
}
