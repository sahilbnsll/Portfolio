"use client";

/**
 * Location map, adapted from the "expand map" reference and drawn as a manga panel.
 *
 * A picture of the real streets around Gurugram (public/img/map-{light,dark}.webp, OpenStreetMap
 * data) printed in black and white under a screentone, inside an inked frame. It tilts toward the
 * pointer; click it (or press Enter) and the panel opens out: the camera dives from the city into
 * the streets of Sector 72, the pin drops with a bounce and the coordinates are typed in.
 *
 * Everything is local (no map engine, no tiles from another host), so it is light and passes the
 * site's content security policy. Under reduced motion nothing tilts or draws; it just opens.
 */

import { useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

const IST = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

/** Live IST clock, ticking once a second. Empty until mounted, so server and client HTML match. */
function useIst() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export type LocationMapProps = {
  location?: string;
  /** Where exactly, shown once the map is opened on the street-level view. */
  area?: string;
  coordinates?: string;
  /** The banner that opens the home page: taller, wider, and it shows more of the city. */
  wide?: boolean;
  className?: string;
};

export function LocationMap({
  location = "Gurugram, India",
  area = "Sector 72, Gurugram",
  coordinates = "28.42° N, 77.03° E",
  wide = false,
  className,
}: LocationMapProps) {
  const reduce = useReducedMotion() ?? false;
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const now = useIst();

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-60, 60], [6, -6]), { stiffness: 300, damping: 30 });
  const rotateY = useSpring(useTransform(mx, [-60, 60], [-6, 6]), { stiffness: 300, damping: 30 });

  const onMove = (e: ReactMouseEvent) => {
    if (reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set(Math.max(-60, Math.min(60, e.clientX - (r.left + r.width / 2))));
    my.set(Math.max(-60, Math.min(60, e.clientY - (r.top + r.height / 2))));
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
    setHovered(false);
  };

  const hour = now ? Number(now.toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Kolkata" })) : 12;
  const awake = hour >= 9 && hour < 22;
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 380, damping: 34 };

  return (
    <div ref={ref} className={cn("relative [perspective:1000px]", className)} onMouseMove={onMove} onMouseEnter={() => setHovered(true)} onMouseLeave={onLeave}>
      <motion.button
        type="button"
        aria-expanded={open}
        aria-label={`${open ? area : location}, ${coordinates}. ${open ? "Close" : "Open"} the map`}
        onClick={() => setOpen((v) => !v)}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        initial={false}
        animate={{ height: wide ? (open ? 520 : 300) : open ? 440 : 168 }}
        transition={spring}
        className={cn(
          "group relative block w-full overflow-hidden rounded-md bg-panel text-left text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4",
          wide
            ? "border-[3px] border-frame shadow-[7px_7px_0_rgb(var(--shade))] focus-visible:outline-accent"
            : "border-2 border-[#15171a] shadow-[5px_5px_0_#15171a] focus-visible:outline-white",
        )}
      >
        {/* the streets, printed like a manga background plate */}
        {/* closed: the city. Opened: the camera dives from the city into the streets of Sector 72
            (public/img/map-near-ink.webp, printed in ink on paper by scripts/capture-map-near.mjs;
            inverted in the dark theme) */}
        <motion.span
          aria-hidden
          className={cn(
            "absolute inset-0 bg-cover bg-center",
            // the banner is big enough to show the roads, so it is printed from the night map, inked
            wide
              ? "bg-[url('/img/map-dark.webp')] [filter:grayscale(1)_brightness(2.9)_contrast(1.3)_invert(1)] dark:[filter:grayscale(1)_brightness(2.1)_contrast(1.15)]"
              : "manga-photo bg-[url('/img/map-light.webp')] dark:bg-[url('/img/map-dark.webp')]",
          )}
          initial={false}
          animate={{ scale: open ? 2.6 : wide ? 1.02 : 1.35, opacity: open ? 0 : 1 }}
          transition={reduce ? { duration: 0 } : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.span
          aria-hidden
          className="absolute inset-0 bg-[url('/img/map-near-ink.webp')] bg-cover bg-center dark:[filter:invert(0.92)_hue-rotate(180deg)]"
          initial={false}
          animate={{ scale: open ? 1 : 0.6, opacity: open ? 1 : 0 }}
          transition={reduce ? { duration: 0 } : { duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* the street view keeps less screentone and vignette, or its roads wash out */}
        <span aria-hidden className={cn("screentone absolute inset-0 transition-opacity duration-500", open ? "opacity-25" : "opacity-60")} />
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 bg-[radial-gradient(transparent_45%,rgb(var(--paper)/0.55))] transition-opacity duration-500",
            open ? "opacity-40" : "opacity-100",
          )}
        />

        {/* the pin. Everything hangs off one zero-size point at the centre of the panel: the ring and
            the dot are centred on it, the dropped marker stands with its tip on it. (Centring with a
            translate on the ring itself broke: the ping animation's scale replaces that transform.) */}
        <span aria-hidden className="absolute left-1/2 top-1/2 size-0">
          <span className="absolute -left-5 -top-5 size-10">
            <span className="block size-full rounded-full border-2 border-accent motion-safe:animate-ping" />
          </span>
          <AnimatePresence initial={false} mode="wait">
            {open ? (
              <motion.svg
                key="pin"
                width="34"
                height="42"
                viewBox="0 0 24 30"
                className="absolute -left-[17px] -top-[39px] origin-bottom drop-shadow-[3px_3px_0_rgb(var(--shade))]"
                initial={reduce ? false : { y: -40, scale: 0.4, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 18, delay: 0.55 }}
              >
                <path d="M12 1.5C6.8 1.5 2.8 5.5 2.8 10.6c0 6.8 9.2 17.4 9.2 17.4s9.2-10.6 9.2-17.4c0-5.1-4-9.1-9.2-9.1z" fill="rgb(var(--accent))" stroke="#15171A" strokeWidth="2" />
                <circle cx="12" cy="10.5" r="3.3" fill="rgb(var(--paper))" stroke="#15171A" strokeWidth="1.6" />
              </motion.svg>
            ) : (
              <motion.span
                key="dot"
                className="absolute -left-2 -top-2 block size-4 rounded-full border-[3px] border-[#15171a] bg-accent"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
              />
            )}
          </AnimatePresence>
        </span>

        {/* captions, typed onto the panel like a manga page */}
        <span className="comic-caption absolute left-3 top-3 z-10">Based in</span>
        {now && (
          <span className="comic-caption absolute right-3 top-3 z-10 tabular-nums max-[359px]:hidden">
            {IST.format(now).toUpperCase()} IST
          </span>
        )}
        <span className={cn("absolute left-3 z-10 max-w-[75%]", wide ? "bottom-6" : "bottom-3")}><span className="block border-2 border-frame bg-paper px-2.5 py-1.5 shadow-[3px_3px_0_rgb(var(--shade))]">
          <motion.span className="block text-sm font-semibold leading-tight" animate={{ x: hovered && !reduce ? 3 : 0 }}>
            {open ? (
              <>
                I live in <span className="text-accent">{area}</span>
              </>
            ) : (
              location
            )}
          </motion.span>
          <AnimatePresence initial={false}>
            {open && (
              <motion.span
                className="block overflow-hidden font-mono text-[0.7rem] text-ink-2"
                initial={reduce ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                {coordinates} · {awake ? "probably at a keyboard" : "probably asleep"}
              </motion.span>
            )}
          </AnimatePresence>
        </span></span>
        <span
          aria-hidden
          className={cn(
            "absolute z-10 bg-ink px-2 py-0.5 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-paper transition-opacity",
            wide ? "left-1/2 top-3 -translate-x-1/2 max-md:hidden" : "bottom-3 right-3 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
          )}
        >
          {open ? "Click to close" : "Click to open"}
        </span>
        {(open || wide) && (
          <span className={cn("absolute z-10", wide ? "bottom-0 left-0" : "bottom-0 right-0")}><span className=" bg-paper/90 px-1 font-mono text-[0.55rem] text-ink-2">
            © OpenStreetMap contributors
          </span></span>
        )}
      </motion.button>
    </div>
  );
}
