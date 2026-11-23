"use client";

import * as React from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { PerformanceMonitor, View } from "@react-three/drei";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { usePathname } from "next/navigation";
import NetworkField from "./NetworkField";
import { journey } from "./journey/journey-store";
import { detectGLTier, glStore, useGL, type GLTier } from "./gl-store";

/**
 * The site's two WebGL layers, mounted once for every page (Providers, loaded after first paint):
 *
 *  - Backdrop: behind the page, the living network field. Paused while the home page's MacBook
 *    intro covers it and while the tab is hidden.
 *  - Scenes: in front of the page but never in the way (pointer-events: none, the header, dialogs
 *    and chat sit above it). Every <Scene3D> on any page draws into this one canvas through a drei
 *    <View>, so the whole site uses one context for its scenes. It stops rendering when no scene is
 *    on screen.
 *
 * Pixel density is capped by device tier and lowered further if the frame rate drops.
 */
export default function GLRoot() {
  const [tier] = React.useState<GLTier>(() => detectGLTier());
  const reduced = usePrefersReducedMotion();
  const { active } = useGL();
  // Phones and tablets start at 1.5 too (3x screens look soft at 1); the monitor below lowers it if frames drop.
  const [dpr, setDpr] = React.useState(1.5);
  const introCovering = useIntroCovering();
  const path = usePathname();
  // A page change flies the backdrop's camera forward (not on the first page)
  const lastPath = React.useRef(path);
  React.useEffect(() => {
    if (lastPath.current !== path) {
      lastPath.current = path;
      journey.flight();
    }
  }, [path]);
  const visible = useTabVisible();

  React.useEffect(() => {
    glStore.set({ tier, ready: tier !== "off" });
    // Lets the page column turn transparent over the backdrop (motion.css).
    document.documentElement.classList.toggle("gl-on", tier !== "off");
    return () => {
      glStore.set({ ready: false });
      document.documentElement.classList.remove("gl-on");
    };
  }, [tier]);

  if (tier === "off") return null;
  const maxDpr = 1.5;
  // The backdrop draws on demand, at most BACKDROP_FPS while it moves: a slow drifting field looks
  // the same at 30 frames a second, and every frame it skips leaves the page's own work room.
  const bgLoop = !visible || introCovering ? "never" : "demand";

  return (
    <>
      {/* The backdrop is for capable machines; phones and modest machines get the plain page. */}
      {tier === "high" && (
        <div aria-hidden="true" className="gl-backdrop">
          <Canvas
            frameloop={bgLoop}
            dpr={Math.min(dpr, 1.25)}
            gl={{ antialias: false, alpha: true, powerPreference: "low-power" }}
            camera={{ position: [0, 0, 10], fov: 55, near: 0.1, far: 60 }}
          >
            <NetworkField count={300} animate={!reduced} path={path} />
            {bgLoop === "demand" && !reduced && <FrameCap fps={BACKDROP_FPS} />}
          </Canvas>
        </div>
      )}
      <div aria-hidden="true" className="gl-scenes">
        <Canvas
          eventSource={typeof document !== "undefined" ? document.body : undefined}
          eventPrefix="client"
          frameloop={active > 0 && visible ? "always" : "never"}
          dpr={dpr}
          gl={{ antialias: tier === "high", alpha: true, powerPreference: "high-performance" }}
          camera={{ position: [0, 0, 8], fov: 40 }}
        >
          <PerformanceMonitor
            onDecline={() => setDpr((d) => Math.max(1, d - 0.25))}
            onIncline={() => setDpr((d) => Math.min(maxDpr, d + 0.25))}
          />
          <View.Port />
        </Canvas>
      </div>
    </>
  );
}

const BACKDROP_FPS = 30;

/** Asks its canvas for a frame at most `fps` times a second (the canvas renders on demand). */
function FrameCap({ fps }: { fps: number }) {
  const invalidate = useThree((s) => s.invalidate);
  React.useEffect(() => {
    let raf = 0;
    let last = 0;
    const step = (t: number) => {
      if (t - last >= 1000 / fps - 2) {
        last = t;
        invalidate();
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [fps, invalidate]);
  return null;
}

/** True while the home page's MacBook intro covers the page (the backdrop has nothing to show). */
function useIntroCovering() {
  const read = () => {
    const c = document.documentElement.classList;
    return c.contains("mb-on") && !c.contains("mb-finished") && location.pathname === "/";
  };
  const [on, setOn] = React.useState(read);
  React.useEffect(() => {
    const mo = new MutationObserver(() => setOn(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return on;
}

function useTabVisible() {
  const [v, setV] = React.useState(true);
  React.useEffect(() => {
    const on = () => setV(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return v;
}
