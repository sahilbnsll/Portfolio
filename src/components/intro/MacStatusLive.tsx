"use client";

import { useEffect, useState } from "react";

/**
 * The live parts of the intro's macOS menu bar: the clock shows the visitor's own date and time
 * (their locale's format, like the real menu bar) and ticks on the minute; the battery shows their
 * device's charge where the browser reports it (Battery Status API: Chrome, Edge), else a full-ish
 * level. Both render a sensible static value first, so the server HTML and first paint are stable.
 */

function clockText(now: Date): string {
  const date = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" })
    .format(now)
    .replace(/,/g, "");
  const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(now);
  return `${date} ${time}`;
}

export function LiveClock({ className }: { className?: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      const now = new Date();
      setText(clockText(now));
      // Next update on the next minute boundary.
      timer = window.setTimeout(tick, 60_000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 50);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);
  // suppressHydrationWarning: the server cannot know the visitor's time; the client fills it in.
  return (
    <span className={className} suppressHydrationWarning>
      {text ?? " "}
    </span>
  );
}

type BatteryLike = {
  level: number;
  charging: boolean;
  addEventListener(type: string, fn: () => void): void;
  removeEventListener(type: string, fn: () => void): void;
};

export function LiveBattery({ className }: { className?: string }) {
  const [state, setState] = useState<{ level: number; charging: boolean }>({ level: 0.8, charging: false });
  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryLike> };
    if (!nav.getBattery) return;
    let battery: BatteryLike | null = null;
    let alive = true;
    const update = () => battery && setState({ level: battery.level, charging: battery.charging });
    nav
      .getBattery()
      .then((b) => {
        if (!alive) return;
        battery = b;
        update();
        b.addEventListener("levelchange", update);
        b.addEventListener("chargingchange", update);
      })
      .catch(() => {});
    return () => {
      alive = false;
      battery?.removeEventListener("levelchange", update);
      battery?.removeEventListener("chargingchange", update);
    };
  }, []);

  const width = Math.max(1.2, 19.4 * Math.min(1, Math.max(0, state.level)));
  return (
    <svg className={className} viewBox="0 0 28 14" fill="none" stroke="currentColor" focusable="false" aria-hidden="true">
      <rect x="0.9" y="0.9" width="23" height="12.2" rx="3.6" strokeWidth="1.4" strokeOpacity=".5" />
      <rect x="2.8" y="2.8" width={width} height="8.4" rx="2" fill="currentColor" stroke="none" />
      <rect x="25.2" y="4.7" width="1.9" height="4.6" rx="0.95" fill="currentColor" fillOpacity=".5" stroke="none" />
      {state.charging ? (
        <path d="M13.6 2.2 9.4 7.6h3.4l-1.2 4.4 4.3-5.5h-3.4z" fill="currentColor" stroke="var(--mb-bolt-edge, #000)" strokeWidth="0.6" />
      ) : null}
    </svg>
  );
}
