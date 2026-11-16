"use client";

import { ChatProvider } from "@/contexts/ChatContext";
import { ViewModeProvider } from "@/contexts/ViewModeContext";
import { TerminalProvider } from "@/contexts/TerminalContext";
import TerminalHost from "./terminal/TerminalHost";
import SmoothCursor from "./SmoothCursor";
import { ThemeProvider, useTheme } from "next-themes";
import { LazyMotion, MotionConfig } from "framer-motion";
import React, { useEffect } from "react";
import { Toaster } from "./ui/Sonner";
import Chat from "./Chat";
import ErrorBoundary from "./ErrorBoundary"; // Import the ErrorBoundary
import ClientOnly from "./ClientOnly"; // Import the new ClientOnly component
import MotionEngine from "./MotionEngine";
import SmoothScroll from "./SmoothScroll";
import dynamic from "next/dynamic";

// The WebGL layers (background field + every 3D scene): three.js loads in its own chunk, after
// first paint, and never on the server.
const GLRoot = dynamic(() => import("./three/GLRoot"), { ssr: false });

/**
 * Mounts the WebGL layers only once the page has loaded and the browser is idle, so three.js never
 * competes with first paint, hydration or the load event (the home page budget counts all three).
 * The backdrop fades in a moment later; section scenes already show their still pictures until then.
 */
function AfterLoad({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    let idle = 0;
    let timer = 0;
    const go = () => {
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(() => setReady(true), { timeout: 2500 });
      else timer = window.setTimeout(() => setReady(true), 600);
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => {
      window.removeEventListener("load", go);
      if (idle && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);
  return ready ? <>{children}</> : null;
}

// framer-motion's features arrive in their own chunk after first paint (Reactive Resume
// uses the same LazyMotion setup). Components use `m.*`; `strict` throws if a full
// `motion.*` component sneaks back in and re-bundles everything.
const loadMotionFeatures = () =>
  import("@/lib/motion-features").then((mod) => mod.default);

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      {/* Reduced motion everywhere: transforms and layout animations are skipped for
        visitors who ask for less motion; opacity fades still run. */}
      <MotionConfig reducedMotion="user">
        {/* No disableTransitionOnChange: every switch goes through switchTheme (src/lib/theme.ts),
            which already turns transitions off once; a second pass here doubled the restyling. */}
        <ThemeProvider attribute="class" defaultTheme="dark">
          {/* <ThemeColorUpdater /> */}
          <ErrorBoundary>
            <ChatProvider>
              <ViewModeProvider>
                <TerminalProvider>
                  {children}
                  <MotionEngine />
                  <SmoothScroll />
                  <AfterLoad>
                    <GLRoot />
                  </AfterLoad>
                  <ClientOnly>
                    <Chat />
                    <TerminalHost />
                    <SmoothCursor />
                  </ClientOnly>
                </TerminalProvider>
              </ViewModeProvider>
            </ChatProvider>
          </ErrorBoundary>
          <Toaster />
        </ThemeProvider>
      </MotionConfig>
    </LazyMotion>
  );
}

function ThemeColorUpdater() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    // Use a timeout 0ms to ensure the browser has applied the new theme's styles
    const timerId = setTimeout(() => {
      // Get the computed background color from the body
      const bodyStyles = window.getComputedStyle(document.body);
      const backgroundColor = bodyStyles.backgroundColor;

      // Find the meta tag
      let metaThemeColor = document.querySelector<HTMLMetaElement>(
        "meta[name='theme-color']",
      );

      if (metaThemeColor) {
        // If it exists, update it
        metaThemeColor.content = backgroundColor;
      } else {
        // Create and append it to the head
        metaThemeColor = document.createElement("meta");
        metaThemeColor.name = "theme-color";
        metaThemeColor.content = backgroundColor;
        document.head.appendChild(metaThemeColor);
      }
    }, 0);

    // Cleanup to clear the timeout if the component unmounts or theme changes quickly
    return () => clearTimeout(timerId);
  }, [resolvedTheme]); // Re-run this effect whenever the theme changes

  return null;
}
