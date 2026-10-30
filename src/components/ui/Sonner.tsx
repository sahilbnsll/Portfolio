"use client";

import type { CSSProperties } from "react";
import { useTheme } from "next-themes";
import { Toaster as Sonner } from "sonner";

/**
 * The site's one toaster (mounted in Providers.tsx), configured like Reactive Resume's:
 * one toast at a time, bottom-centre, 6 s, ink background. "Ink" is the foreground token
 * used as the surface, so the toast is dark on the light theme and light on the dark one.
 * Toasts are announced politely by Sonner (`aria-live="polite"`).
 */
export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      position="bottom-center"
      visibleToasts={1}
      duration={6000}
      offset={24}
      // Set explicitly: without it Sonner reads getComputedStyle(<html>).direction on every
      // render, which forced a full-page restyle in the middle of each theme switch.
      dir="ltr"
      // Inverted on purpose: Sonner picks secondary text and close-button colours from this.
      theme={resolvedTheme === "dark" ? "light" : "dark"}
      style={
        {
          "--normal-bg": "hsl(var(--foreground))",
          "--normal-text": "hsl(var(--background))",
          "--normal-border": "hsl(var(--foreground))",
        } as CSSProperties
      }
      toastOptions={{ classNames: { toast: "font-sans text-ui shadow-e3", description: "text-small opacity-80" } }}
    />
  );
}
