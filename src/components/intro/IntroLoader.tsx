"use client";

import * as React from "react";

/**
 * The curtain before the intro: greetings in a few languages and a load counter while the scene
 * gets ready, then it lifts off the closed laptop. Server-rendered and animated in CSS
 * (macbook-intro.css), so it is on the first paint and keeps moving while the page hydrates. It
 * shows only where the laptop scene plays (html.mb-on, wide screens, motion allowed).
 *
 * The counter follows what is really loading, in this order:
 *   pictures of the first view (0–45%) → page loaded (50%) → fonts (60%) →
 *   the 3D laptop's code (70%) → the laptop ready to show, html.mb-3d / mb-css (100%).
 * Between two steps it creeps towards the next one, never onto it. At 100% it holds a beat and
 * lifts, but not before MIN_MS. A laptop is always on the desk by then: after MAX_MS the scene is
 * asked to fall back to the CSS laptop, and the curtain waits for that instead.
 */
const GREETINGS = ["Hello", "नमस्ते", "Bonjour", "Hola", "Ciao", "Hallo", "こんにちは", "안녕하세요"];
const LANGS = ["en", "hi", "fr", "es", "it", "de", "ja", "ko"];
const STEP_MS = 700; // per greeting; the CSS cycle is GREETINGS.length * STEP_MS
const MIN_MS = 2_800;
/** Back again in the same visit (everything cached): the curtain only waits for the laptop. */
const MIN_REPEAT_MS = 1_200;
/** After this the laptop switches to its CSS stand-in (if the 3D one is still not ready) and the
 *  curtain lifts as soon as that is on the page; HARD_MS lifts it whatever happens. */
const MAX_MS = 25_000;
const HARD_MS = 32_000;
const LIFT_MS = 1_100;
const SCENE_MEDIA = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";

const STAGES: [number, string][] = [
  [0, "Loading pictures"],
  [50, "Setting the desk"],
  [60, "Bringing the laptop"],
  [70, "Waking the laptop"],
  [100, "Ready"],
];

export default function IntroLoader() {
  const [state, setState] = React.useState<"on" | "out" | "gone">("on");
  const countRef = React.useRef<HTMLSpanElement>(null);
  const labelRef = React.useRef<HTMLSpanElement>(null);
  const barRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = document.documentElement;
    const plays =
      root.classList.contains("mb-on") &&
      window.matchMedia(SCENE_MEDIA).matches &&
      CSS.supports("animation-timeline: scroll()");
    if (!plays) {
      setState("gone");
      return;
    }

    // Hold the page still meanwhile: scrolling would play the intro behind the curtain. Captured on
    // window first, so the smooth-scroll library never sees these either.
    const KEYS = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"];
    const block = (e: Event) => {
      if (e instanceof KeyboardEvent && !KEYS.includes(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const opts = { capture: true, passive: false } as const;
    const events = ["wheel", "touchmove", "keydown"] as const;
    events.forEach((t) => window.addEventListener(t, block, opts));
    const release = () => events.forEach((t) => window.removeEventListener(t, block, opts));

    // Timed from when the page began to arrive, not from the request: a slow server reply should
    // not eat into the greetings or the cap.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const start = nav?.responseStart ?? 0;
    const elapsed = () => performance.now() - start;

    let repeat = false;
    try {
      repeat = sessionStorage.getItem("mb-greeted") === "1";
      sessionStorage.setItem("mb-greeted", "1");
    } catch {
      /* storage blocked: treat as a first visit */
    }
    const minMs = repeat ? MIN_REPEAT_MS : MIN_MS;

    let fonts = false;
    document.fonts?.ready.then(() => (fonts = true));

    /** How far loading really is (0–100), and the next step it is heading for. */
    const target = (): [number, number] => {
      const ready3d = root.classList.contains("mb-3d");
      const readyCss = root.classList.contains("mb-css") && !!document.querySelector(".mb-overlay > .mb-stage");
      if (ready3d || readyCss) return [100, 100];
      if (document.querySelector(".mb3-layer")) return [70, 100];
      if (document.readyState === "complete" && fonts) return [60, 70];
      if (document.readyState === "complete") return [50, 60];
      const imgs = [...document.images].filter((i) => i.loading !== "lazy");
      const done = imgs.filter((i) => i.complete).length;
      return [imgs.length ? Math.round((45 * done) / imgs.length) : 0, 50];
    };

    let shown = 0;
    let raf = 0;
    let lifted = false;
    let fullAt = 0;
    let askedFallback = false;
    const paint = (v: number) => {
      const n = Math.floor(v);
      if (countRef.current) countRef.current.textContent = String(n).padStart(3, "0");
      if (barRef.current) barRef.current.style.transform = `scaleX(${v / 100})`;
      if (labelRef.current) {
        const label = [...STAGES].reverse().find(([at]) => n >= at)?.[1] ?? STAGES[0][1];
        if (labelRef.current.textContent !== label) labelRef.current.textContent = label;
      }
    };
    const lift = () => {
      if (lifted) return;
      lifted = true;
      cancelAnimationFrame(raf);
      paint(100);
      release();
      setState("out");
      window.setTimeout(() => setState("gone"), LIFT_MS + 100);
    };
    const tick = () => {
      const [reached, next] = target();
      // Ease towards what has loaded; creep (slowly, and never onto it) towards the next step.
      const goal = Math.max(reached, Math.min(next - 1, shown + 0.06));
      shown = Math.min(100, shown + (goal - shown) * 0.08 + (goal > shown ? 0.05 : 0));
      if (reached === 100 && shown > 99.5) shown = 100;
      paint(shown);
      if (shown === 100) {
        fullAt ||= elapsed();
        if (elapsed() - fullAt > 350 && elapsed() > minMs) return lift();
      }
      if (elapsed() > MAX_MS && !askedFallback) {
        askedFallback = true;
        window.dispatchEvent(new Event("mb:fallback"));
      }
      if (elapsed() > HARD_MS) return lift();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      release();
    };
  }, []);

  if (state === "gone") return null;
  return (
    <div
      className="mb-loader"
      data-state={state}
      role="progressbar"
      aria-label="Loading the page"
      aria-busy={state === "on"}
      style={{ "--mb-greet-n": GREETINGS.length, "--mb-greet-step": `${STEP_MS}ms` } as React.CSSProperties}
    >
      <div className="mb-loader-greet" aria-hidden="true">
        {GREETINGS.map((g, i) => (
          <span key={g} lang={LANGS[i]} style={{ "--i": i } as React.CSSProperties}>
            <i />
            {g}
          </span>
        ))}
      </div>
      <div className="mb-loader-foot" aria-hidden="true">
        <span className="mb-loader-kicker">~/sahilbansal.net</span>
        <span ref={labelRef} className="mb-loader-label">
          {STAGES[0][1]}
        </span>
        <span className="mb-loader-count">
          <span ref={countRef}>000</span>
          <small>%</small>
        </span>
      </div>
      <div className="mb-loader-track" aria-hidden="true">
        <div ref={barRef} className="mb-loader-bar" />
      </div>
    </div>
  );
}
