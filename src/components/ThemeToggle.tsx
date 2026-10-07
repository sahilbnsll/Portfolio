"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { LightPullThemeSwitcher } from "./ui/light-pull-theme-switcher";
import { useSound } from "@/hooks/useSound";

/**
 * Swap the theme class with transitions suppressed for one frame, so every colour changes
 * at once instead of each element easing between palettes on its own schedule (which reads
 * as flicker). Approach from Reactive Resume (MIT).
 */
function applyThemeClass(next: "light" | "dark") {
  const root = document.documentElement;
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.append(style);

  root.classList.remove(next === "dark" ? "light" : "dark");
  root.classList.add(next);
  root.style.colorScheme = next;
  void window.getComputedStyle(root).color; // flush styles while transitions are off
  // A timer, not rAF: rAF never fires in a hidden tab, which would leave transitions off.
  window.setTimeout(() => style.remove(), 1);
}

/**
 * Header theme control: a pull-cord switch with Reactive Resume's sun/moon icons. Pulling
 * (or clicking) switches the whole page in a single frame, with an on/off click, while the
 * chip's icon turns over.
 */
export default function ThemeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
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

  const toggle = () => {
    const next = document.documentElement.classList.contains("dark") ? "light" : "dark";
    applyThemeClass(next);
    setTheme(next);
    (next === "light" ? playOn : playOff)();
    return next;
  };

  return <LightPullThemeSwitcher label={label} onToggle={toggle} className="-my-1" />;
}
