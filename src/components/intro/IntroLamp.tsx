"use client";

import { useTheme } from "next-themes";
import { useCallback, useEffect, useRef, useState } from "react";
import { PullCordLamp } from "@/components/ui/pull-cord-lamp";
import { useSound } from "@/hooks/useSound";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { switchTheme } from "@/lib/theme";

/**
 * A pendant lamp hanging beside the laptop on the home page's intro: pull its cord to switch the
 * site between light and dark. Lit means the light theme; pulling it plays the site's switch
 * sounds and the same theme sweep as the header's switch (switchTheme).
 *
 * Its metal is the laptop's own (silver in light, Space Gray in dark): the lamp's `auto` finish
 * reads the --tui-obj-* tokens set on .mb-lamp in macbook-intro.css, and redraws when the theme
 * class on <html> changes. Hidden with the rest of the intro (phones, reduced motion, crawlers).
 */
export default function IntroLamp() {
  const { resolvedTheme, setTheme } = useTheme();
  const setThemeRef = useRef(setTheme);
  setThemeRef.current = setTheme;
  const reduceMotion = usePrefersReducedMotion();
  const playOn = useSound("/sounds/switch-on.mp3", 0.5);
  const playOff = useSound("/sounds/switch-off.mp3", 0.5);
  // The theme is only known in the browser; the lamp is canvas-drawn anyway, so it mounts there.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const onChange = useCallback(
    (on: boolean) => {
      (on ? playOn : playOff)();
      switchTheme(on ? "light" : "dark", (t) => setThemeRef.current(t), { animate: !reduceMotion });
    },
    [playOn, playOff, reduceMotion],
  );

  return (
    <div className="mb-lamp">
      {mounted ? (
        <PullCordLamp
          size="fill"
          on={resolvedTheme !== "dark"}
          onChange={onChange}
          finish="auto"
          shade="dome"
          bulb="clear"
          warmth={2700}
          cord={1.15}
          light={45}
          label="Lamp: pull to switch between light and dark theme"
        />
      ) : null}
    </div>
  );
}
