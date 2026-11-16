"use client";

import dynamic from "next/dynamic";
import { Icon } from "@/components/ui/icon";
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
    // Phones and tablets keep the picture until the map is touched: the live map's engine and
    // tiles are the heaviest download on the page, and most visitors on a phone only look at it.
    if (window.matchMedia("(pointer: coarse)").matches) return;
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

      {/* Map data credit, required by OpenStreetMap's licence (ODbL) and OpenFreeMap. Compact:
          an ⓘ that opens to the credit line. Here rather than MapLibre's own control so it also
          covers the static picture (a screenshot of the same data). Top-left, because the hero
          photo cards overlap the banner's bottom-right corner. */}
      <details className="group/credit absolute left-2.5 top-2.5 z-[6] sm:left-3 sm:top-3">
        <summary
          title="Map data credits"
          className="touch-target grid size-7 cursor-pointer list-none place-items-center rounded-md border border-border/40 bg-background/80 text-muted-foreground shadow-sm backdrop-blur-md transition-colors duration-quick hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden"
        >
          <Icon name="info" size={16} />
          <span className="sr-only">Map data credits</span>
        </summary>
        <p className="absolute left-full top-0 ml-1.5 w-max max-w-[min(26rem,calc(100vw-6rem))] rounded-md border border-border/40 bg-background/90 px-2.5 py-1 text-micro leading-relaxed text-muted-foreground shadow-sm backdrop-blur-md [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-foreground">
          <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>{" "}
          <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">© OpenMapTiles</a>{" "}
          Data from{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>
        </p>
      </details>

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
