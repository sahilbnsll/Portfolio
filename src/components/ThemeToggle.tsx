"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { LightPullThemeSwitcher } from "./ui/light-pull-theme-switcher";
import { useSound } from "@/hooks/useSound";
import { applyThemeClass } from "@/lib/theme";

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
