"use client";

/**
 * Site-wide sound hooks that need no wiring at each use: a THUNK! for every download link, and a
 * typewriter key for each keystroke in the terminal. Copy and send call lib/sfx directly, since only
 * they know when the action succeeded.
 */

import { useEffect } from "react";
import { play, sfx } from "@/lib/sfx";

export default function SfxLayer() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[download]");
      if (a) sfx("download", a);
    };
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.dataset.slot !== "terminal-input" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.length === 1 || e.key === "Backspace" || e.key === "Enter") play("key");
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
  return null;
}
