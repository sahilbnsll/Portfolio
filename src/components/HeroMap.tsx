"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// The live MapLibre map (~200 KB of JS, a WebGL context and remote vector tiles) is not
// needed to paint the page. It loads once the browser is idle after `load`, or sooner on
// the first pointer/touch over the map, and only while the map is on screen.
const LocationMap = dynamic(() => import("@/components/ui/expand-map").then((m) => m.LocationMap), { ssr: false });

const IST = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

/** Live IST clock, ticking once a second. Empty until mounted, so server and client HTML match. */
function useIstTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(`${IST.format(new Date())} IST`);
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/**
 * Hero map banner. Paints a static, theme-matched picture of the live map's opening view
 * (public/img/map-{light,dark}.webp, captured by scripts/capture-map.mjs). As a CSS background,
 * only the current theme's image is downloaded. When the live map has rendered, the picture
 * fades out over D3 and the map flies in, so nothing shifts or blanks.
 */
export default function HeroMap() {
  const ref = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const time = useIstTime();

  useEffect(() => {
    if (live) return;
    const el = ref.current;
    if (!el) return;
    let idleId = 0;
    let timer = 0;
    let visible = true;
    let loaded = document.readyState === "complete";

    const start = () => {
      idleId = timer = 0;
      if (visible) setLive(true);
    };
    const schedule = () => {
      loaded = true;
      if (!visible || idleId || timer) return;
      // Safari has no requestIdleCallback.
      if (typeof window.requestIdleCallback === "function") idleId = window.requestIdleCallback(start, { timeout: 4000 });
      else timer = window.setTimeout(start, 1500);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && loaded) schedule();
    });
    io.observe(el);
    if (!loaded) window.addEventListener("load", schedule, { once: true });

    return () => {
      io.disconnect();
      window.removeEventListener("load", schedule);
      if (idleId && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      clearTimeout(timer);
    };
  }, [live]);

  const wake = () => setLive(true);

  return (
    <div
      ref={ref}
      onPointerEnter={wake}
      onTouchStart={wake}
      className="group relative h-48 w-full select-none overflow-hidden rounded-2xl border border-border/60 bg-muted/20 sm:h-56 md:h-64"
    >
      {live && <LocationMap onReady={() => setReady(true)} />}

      {/* Static stand-in for the live map's first frame. */}
      <div
        aria-hidden="true"
        data-ready={ready}
        className="pointer-events-none absolute inset-0 z-[3] bg-[url('/img/map-light.webp')] bg-cover bg-center [transition:opacity_var(--d3)_var(--ease)] data-[ready=true]:opacity-0 dark:bg-[url('/img/map-dark.webp')]"
      />

      {/* Bottom fade into the page background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-16"
        style={{ background: "linear-gradient(transparent, hsl(var(--background) / 0.65) 55%, hsl(var(--background)))" }}
      />

      {time && (
        <div className="pointer-events-none absolute right-0 top-0 z-[5] p-2.5 sm:p-3">
          <div className="rounded-md border border-border/40 bg-background/80 px-2.5 py-1 font-mono text-xs tabular-nums text-muted-foreground shadow-sm backdrop-blur-md">
            {time}
          </div>
        </div>
      )}
    </div>
  );
}
