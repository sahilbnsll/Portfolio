"use client";

/**
 * Inkwell scroll comic: a comic you read by scrolling the page. Adapted from the "Inkwell Scroll
 * Comic" component and rebuilt around my own story: three inked panels, one camera.
 *
 *   I    The first panel opens like a page; the camera pulls back off me on a mountain road, the
 *        title inks itself into the sky, a terminal slides in from the side (`terraform init`).
 *   II   A close-up slides in from the other side and grows into the second panel while the first
 *        tilts away: "then the page comes in".
 *   III  A server rack on a hill; the moon rises *behind* it, a second terminal slides in
 *        (`terraform apply`), and the camera pushes into the rack's one orange status light, which
 *        floods the screen and becomes the heading of the next chapter.
 *
 * Driven by the page's own scroll (a sticky stage in a tall section: no nested scroller, so the
 * wheel, keyboard, scrollbar and anchor links all behave). Every frame is a function of scroll
 * progress, so scrolling back plays it in reverse. Positions are written straight to the DOM in one
 * requestAnimationFrame loop that runs only while the section is on screen; React renders once.
 * Pictures are laid out at the size the camera wants rather than scaled up with a transform, so
 * they stay sharp. Under reduced motion the same page is shown still, as one sheet.
 *
 * Contract with the section after it: that section continues on the flood colour and, with motion
 * allowed, pulls itself up by 44svh (the heading takes the top 56svh of the stage), so its content
 * rises in under the heading while the stage is still pinned. The flood completes before that.
 */

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import Image from "@/components/ui/image";
import { cn } from "@/lib/utils";
import "./inkwell-scroll-comic.css";

export type ComicPhoto = {
  src: string;
  alt: string;
  /** Intrinsic size, for the camera's arithmetic. */
  w: number;
  h: number;
  /** The point the camera keeps centred, as fractions of the picture. */
  fx: number;
  fy: number;
};

export type InkwellScrollComicProps = {
  /** Accessible name of the section, and its heading for assistive technology. */
  label: string;
  /** Inked into the first panel's sky. */
  name: string;
  photos: { wide: ComicPhoto; face: ComicPhoto };
  /** Six captions, in reading order: two per panel. */
  captions: readonly [string, string, string, string, string, string];
  terminals: { first: string[]; second: string[] };
  /** What the light floods into: the next chapter's heading. */
  outro: { eyebrow: string; title: ReactNode; link: { label: string; href: string } };
};

// #region timeline
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 0 before a, 1 after b, linear between. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Frame-rate independent smoothing factor for a time constant tau (s). */
export const damp = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);
/** How many characters of a caption are typed at progress t. */
export const typed = (len: number, t: number) => Math.round(len * clamp(t));

/**
 * Scroll beats, as fractions of the section's scroll. Each exit finishes before the next entrance.
 * The flood is complete by 0.87: the next section starts rising in under the heading at about 0.9.
 */
export const BEATS = {
  pullBack: [0, 0.09],
  cap: [
    [0, 0.03],
    [0.05, 0.1],
    [0.38, 0.43],
    [0.43, 0.49],
    [0.61, 0.65],
    [0.68, 0.73],
  ],
  termIn: [0.06, 0.12],
  faceIn: [0.13, 0.19],
  aOut: [0.25, 0.34],
  faceGrow: [0.27, 0.38],
  bOut: [0.5, 0.56],
  cIn: [0.55, 0.62],
  moonRise: [0.56, 0.68],
  led: [0.63, 0.67],
  term2In: [0.64, 0.7],
  push: [0.73, 0.86],
  flood: [0.8, 0.87],
  outro: [0.84, 0.89],
} as const;

/**
 * Camera: where a picture of size (iw, ih) sits inside a frame (fw, fh) when it covers the frame at
 * zoom z, with its focal point (fx, fy) as near the frame's centre as the edges allow. Returns the
 * picture's box in frame pixels.
 */
export function cover(iw: number, ih: number, fw: number, fh: number, z: number, fx: number, fy: number) {
  const s = Math.max(fw / iw, fh / ih) * z;
  const w = iw * s;
  const h = ih * s;
  const x = clamp(fw / 2 - fx * w, fw - w, 0);
  const y = clamp(fh / 2 - fy * h, fh - h, 0);
  return { x, y, w, h };
}
// #endregion

/** Panel three is drawn, not photographed: a 3:2 scene laid out in fractions of its own box. */
const SCENE = { w: 1536, h: 1024, fx: 0.5, fy: 0.6 };
/** The rack's status light: centre and radius, as fractions of the scene's width and height. */
const LED = { x: 0.5, y: 0.5, r: 0.011 };

type Box = { x: number; y: number; w: number; h: number };

function Terminal({ lines, className }: { lines: string[]; className?: string }) {
  return (
    <div className={cn("isc-inset", className)} data-term="">
      <div className="flex gap-1 border-b border-white/10 px-2.5 py-1.5">
        <span className="size-1.5 rounded-full bg-[#fb923c]" />
        <span className="size-1.5 rounded-full bg-white/30" />
        <span className="size-1.5 rounded-full bg-white/30" />
      </div>
      <div className="px-3 py-2">
        {lines.map((l, i) => (
          <p
            key={i}
            className={l.startsWith("$") ? "text-[#fdba74]" : /complete|initialized/i.test(l) ? "text-[#86efac]" : "text-white/70"}
          >
            {l}
          </p>
        ))}
      </div>
    </div>
  );
}

/** Panel three's scene: night sky, the moon (its own layer, behind everything else), hills, steps, the rack. */
function RackScene() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[linear-gradient(to_bottom,#0c1417,#16282d_62%,#1d353b)]">
      <svg aria-hidden className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 100 100">
        {[
          [8, 12], [22, 6], [35, 18], [48, 9], [63, 14], [77, 5], [90, 16], [14, 30], [84, 28], [56, 26], [28, 38], [94, 40], [70, 34], [4, 44],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 0.3 : 0.5} fill="#ece9e2" opacity={i % 2 ? 0.5 : 0.85} />
        ))}
      </svg>
      <span
        data-moon=""
        className="absolute left-[33%] top-[4%] block aspect-square w-[34%] rounded-full bg-[radial-gradient(circle_at_38%_35%,#f7f1e3,#e5dcc8_60%,#cfc3a8)] shadow-[0_0_60px_10px_rgba(247,241,227,0.18)]"
      >
        <span className="absolute left-[22%] top-[30%] size-[14%] rounded-full bg-[#d9cdb2]" />
        <span className="absolute left-[58%] top-[55%] size-[10%] rounded-full bg-[#d9cdb2]" />
        <span className="absolute left-[44%] top-[18%] size-[7%] rounded-full bg-[#d9cdb2]" />
      </span>
      <svg aria-hidden className="absolute inset-x-0 bottom-0 h-[40%] w-full" preserveAspectRatio="none" viewBox="0 0 100 40">
        <path d="M0 18 Q20 8 38 16 T72 12 T100 17 V40 H0Z" fill="#0f1d21" />
        <path d="M0 28 Q25 20 50 26 T100 24 V40 H0Z" fill="#0a1316" />
      </svg>
      {/* steps up to the rack */}
      <span className="absolute bottom-[8%] left-[30%] h-[3%] w-[40%] bg-[#2a3134]" />
      <span className="absolute bottom-[4%] left-[24%] h-[4%] w-[52%] bg-[#22292c]" />
      <span className="absolute bottom-0 left-[18%] h-[4%] w-[64%] bg-[#1a2023]" />
      {/* the rack */}
      <div className="absolute left-[39%] top-[27%] flex h-[62%] w-[22%] flex-col justify-between rounded-t-[2px] border border-white/10 bg-[#0b0d0f] px-[2.2%] py-[2.4%] shadow-[0_0_40px_rgba(0,0,0,0.6)]">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="relative h-[8%] rounded-[1px] bg-[#1a1d21]">
            <span className="absolute left-[8%] top-1/2 h-px w-[46%] -translate-y-1/2 bg-white/10" />
            <span className={cn("absolute right-[10%] top-1/2 size-[3px] -translate-y-1/2 rounded-full", i % 3 === 1 ? "bg-[#4ade80]/70" : "bg-white/20")} />
          </div>
        ))}
      </div>
      {/* the status light the camera pushes into */}
      <span
        data-led=""
        style={{ left: `${LED.x * 100}%`, top: `${LED.y * 100}%`, width: `${LED.r * 200}%` }}
        className="absolute block aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#fb923c] opacity-0 shadow-[0_0_12px_4px_rgba(251,146,60,0.7)]"
      />
    </div>
  );
}

function Caption({ text, capRef, typedRef }: { text: string; capRef?: (el: HTMLParagraphElement | null) => void; typedRef?: (el: HTMLSpanElement | null) => void }) {
  return (
    <p ref={capRef} className="isc-cap">
      <span className="isc-ghost">{text}</span>
      <span>
        <span ref={typedRef} />
        <i className="isc-caret" />
      </span>
    </p>
  );
}

function OutroContent({ outro }: { outro: InkwellScrollComicProps["outro"] }) {
  return (
    <div className="container-page flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="comic-caption comic-caption-light mb-5">{outro.eyebrow}</p>
        <p aria-hidden className="display max-w-3xl text-[clamp(2.2rem,5vw,4rem)]">
          {outro.title}
        </p>
      </div>
      <Link
        href={outro.link.href}
        className="inline-flex shrink-0 items-center gap-2 self-start border-2 border-[#15171a] bg-[#15171a] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#f6f3ec] shadow-[3px_3px_0_#f6f3ec] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 md:self-end"
      >
        {outro.link.label} <span aria-hidden>→</span>
      </Link>
    </div>
  );
}

const ROMAN = ["I", "II", "III"];

export default function InkwellScrollComic(props: InkwellScrollComicProps) {
  const { label, name, photos, captions, terminals, outro } = props;
  const [still, setStill] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const aRef = useRef<HTMLDivElement>(null);
  const bRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const floodRef = useRef<HTMLDivElement>(null);
  const outroRef = useRef<HTMLDivElement>(null);
  const pageNoRef = useRef<HTMLParagraphElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const capRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const typedRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (still) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    const A = aRef.current;
    const B = bRef.current;
    const C = cRef.current;
    const disc = discRef.current;
    const floodEl = floodRef.current;
    const outroEl = outroRef.current;
    if (!section || !stage || !A || !B || !C || !disc || !floodEl || !outroEl) return;

    const q = (el: Element, s: string) => el.querySelector(s) as HTMLElement;
    const aCam = q(A, ".isc-cam");
    const bCam = q(B, ".isc-cam");
    const cCam = q(C, ".isc-cam");
    const moon = q(C, "[data-moon]");
    const led = q(C, "[data-led]");
    const title = q(A, ".isc-title");
    const titleChars = Array.from(title.querySelectorAll<HTMLElement>(".isc-title-ch"));
    const term1 = q(A, "[data-term]");
    const term2 = q(C, "[data-term]");
    const T = BEATS;
    const { wide: WIDE, face: FACE } = photos;

    let W = 0;
    let H = 0;
    let G = 32;
    let portrait = false;
    let wide: Box = { x: 0, y: 0, w: 0, h: 0 };
    let tall: Box = { x: 0, y: 0, w: 0, h: 0 };
    let insetW = 0;
    /** The right edge panels and insets keep inside. */
    let edge = 0;
    let dirty = true;

    /* captions: panel, left or right inset, top or bottom inset, max width (fractions of the panel) */
    type Place = { p: HTMLElement; l: number | null; t: number | null; r?: number; b?: number; mw: number; outside?: "left" | "right" };
    const places = (): Place[] => {
      const narrowB = W < tall.w + 2 * 280 + G * 2;
      return [
        { p: A, l: 0.03, t: 0.05, mw: portrait ? 0.58 : 0.34 },
        { p: A, l: portrait ? 0.05 : 0.3, t: null, b: 0.05, mw: portrait ? 0.7 : 0.36 },
        narrowB ? { p: B, l: 0.05, t: 0.04, mw: 0.75 } : { p: B, l: null, t: 0.2, mw: 0.5, outside: "left" },
        narrowB ? { p: B, l: null, t: null, r: 0.05, b: 0.04, mw: 0.85 } : { p: B, l: null, t: null, r: 0, b: 0.16, mw: 0.62, outside: "right" },
        { p: C, l: 0.03, t: 0.05, mw: portrait ? 0.6 : 0.3 },
        { p: C, l: 0.03, t: null, b: 0.05, mw: portrait ? 0.62 : 0.32 },
      ];
    };

    const placeCaps = () => {
      const pl = places();
      capRefs.current.forEach((el, i) => {
        const c = pl[i];
        if (!el || !c) return;
        const pw = c.p === B ? tall.w : wide.w;
        const ph = c.p === B ? tall.h : wide.h;
        // keep clear of the chapter rail on the right edge of wide screens
        const mw = c.outside ? Math.min(300, c.outside === "left" ? tall.x - G - 22 : edge - tall.x - tall.w - 22) : pw * c.mw;
        el.style.maxWidth = Math.max(150, mw) + "px";
        el.style.width = "max-content";
        const bw = el.offsetWidth;
        const bh = el.offsetHeight;
        let x: number;
        let y: number;
        if (c.outside === "left") x = -bw - 22;
        else if (c.outside === "right") x = pw + 22;
        else x = c.l !== null ? c.l * pw : pw - (c.r ?? 0) * pw - bw;
        if (c.t !== null) y = c.t * ph;
        else y = ph - (c.b ?? 0) * ph - bh;
        // phones: the first caption sits under the title instead of beside it
        if (i === 0 && portrait) y = title.offsetTop + title.offsetHeight + 10;
        el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      });
    };

    const layout = () => {
      const r = stage.getBoundingClientRect();
      W = r.width;
      H = r.height;
      G = W < 640 ? 16 : 32;
      portrait = W < H * 0.9;
      // the header sits over the top of the stage; the page number and hint under the panels
      const top = 72;
      const bottom = 44;
      // on wide screens keep clear of the chapter rail on the right edge
      const right = W >= 1280 ? 76 : G;
      const aw = W - G - right;
      const ah = H - top - bottom;
      let fw = Math.min(aw, ah * 1.5);
      let fh = fw / 1.5;
      if (portrait) {
        fw = aw;
        fh = Math.min(ah, fw * 1.55);
      }
      wide = { x: G + (aw - fw) / 2, y: top + (ah - fh) / 2, w: fw, h: fh };
      let tw = Math.min(aw, ah * 0.72);
      let th = tw / 0.72;
      if (portrait) {
        tw = aw;
        th = Math.min(ah, tw * 1.35);
      }
      tall = { x: G + (aw - tw) / 2, y: top + (ah - th) / 2, w: tw, h: th };
      edge = W - right;
      insetW = clamp(wide.w * (portrait ? 0.5 : 0.26), 160, 260);
      stage.style.setProperty("--isc-cap-fs", (W < 640 ? 11.5 : W < 1100 ? 12.5 : 13.5) + "px");
      stage.style.setProperty("--isc-term-fs", (W < 640 ? 9.5 : 11) + "px");
      for (const P of [A, C]) {
        P.style.width = wide.w + "px";
        P.style.height = wide.h + "px";
      }
      term1.style.width = insetW + "px";
      term2.style.width = insetW + "px";
      // the title fills the top right of the first panel's sky
      title.style.fontSize = "100px";
      const tw0 = title.getBoundingClientRect().width || 300;
      const fs = Math.min((wide.w * (portrait ? 0.62 : 0.36) * 100) / tw0, wide.h * 0.28);
      title.style.fontSize = fs + "px";
      const tx = wide.w - (tw0 * fs) / 100 - wide.w * 0.05;
      const ty = wide.h * 0.05;
      title.style.left = tx + "px";
      title.style.top = ty + "px";
      placeCaps();
      dirty = true;
    };

    const ro = new ResizeObserver(layout);
    ro.observe(stage);
    layout();
    document.fonts?.ready.then(layout);

    const cam = (camEl: HTMLElement, I: { w: number; h: number }, fw: number, fh: number, z: number, fx: number, fy: number) => {
      const c = cover(I.w, I.h, fw, fh, z, fx, fy);
      camEl.style.width = c.w + "px";
      camEl.style.height = c.h + "px";
      camEl.style.transform = `translate3d(${c.x.toFixed(2)}px,${c.y.toFixed(2)}px,0)`;
      return c;
    };
    const place = (el: HTMLElement, x: number, y: number, extra = "") => {
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)${extra}`;
    };
    const show = (el: HTMLElement, on: boolean) => {
      const v = on ? "visible" : "hidden";
      if (el.style.visibility !== v) el.style.visibility = v;
    };

    const read = () => {
      const r = section.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      return {
        target: total > 0 ? clamp(-r.top / total) : 0,
        // how far the section has come up the screen: the first panel opens as it arrives
        enter: clamp(1 - r.top / window.innerHeight),
      };
    };

    let { target, enter } = read();
    let p = target;
    let last = performance.now();
    let raf = 0;
    let lastP = -1;
    let lastEnter = -1;

    const draw = () => {
      // ---- panel I: opens like a page, the camera pulls back off me ----
      const open = easeOut(span(enter, 0.3, 0.8));
      const aOut = easeInOut(span(p, ...T.aOut));
      A.style.clipPath = open < 1 ? `inset(0 0 ${((1 - open) * 100).toFixed(2)}% 0)` : "";
      place(A, wide.x, wide.y - aOut * (wide.y + wide.h + 40), ` rotateX(${(aOut * 32).toFixed(2)}deg)`);
      show(A, open > 0 && aOut < 1);
      const zA =
        lerp(1.3, 1.12, easeOut(span(enter, 0.4, 1))) -
        0.12 * easeInOut(span(p, ...T.pullBack)) +
        0.06 * span(p, T.pullBack[1], T.aOut[1]);
      cam(aCam, WIDE, wide.w, wide.h, zA, WIDE.fx, WIDE.fy);
      titleChars.forEach((ch, i) => {
        const k = easeOut(span(enter, 0.55 + i * 0.05, 0.85 + i * 0.05));
        ch.style.opacity = String(k);
        ch.style.transform = `translate3d(0,${((1 - k) * 0.25).toFixed(3)}em,0)`;
      });
      const termK = easeOut(span(p, ...T.termIn));
      place(
        term1,
        -Math.min(insetW * 0.22, wide.x - 8) - (1 - termK) * (wide.x + insetW * 1.2),
        wide.h * (portrait ? 0.6 : 0.4),
        ` rotate(${((1 - termK) * -10 - 2).toFixed(2)}deg)`,
      );
      show(term1, termK > 0);

      // ---- the close-up, which slides in as an inset and grows into panel II ----
      const faceK = easeOut(span(p, ...T.faceIn));
      const grow = easeInOut(span(p, ...T.faceGrow));
      const bOut = easeInOut(span(p, ...T.bOut));
      const iw = insetW * 0.9;
      const ih = iw * 1.25;
      const ix = wide.x + wide.w - iw + Math.min(iw * 0.22, edge - wide.x - wide.w - 8) + (1 - faceK) * (W - wide.x - wide.w + iw * 1.2);
      const iy = wide.y + wide.h * 0.34;
      const bx = lerp(ix, tall.x, grow);
      const by = lerp(iy, tall.y, grow) - bOut * (tall.y + tall.h + 40);
      const bw = lerp(iw, tall.w, grow);
      const bh = lerp(ih, tall.h, grow);
      B.style.width = bw + "px";
      B.style.height = bh + "px";
      place(B, bx, by, ` rotate(${((1 - grow) * 3).toFixed(2)}deg) rotateX(${(bOut * 28).toFixed(2)}deg)`);
      show(B, faceK > 0 && bOut < 1);
      const zB = lerp(2.1, 1, grow) + 0.05 * span(p, T.faceGrow[1], T.bOut[0]);
      cam(bCam, FACE, bw, bh, zB, lerp(FACE.fx + 0.04, FACE.fx, grow), lerp(FACE.fy - 0.04, FACE.fy, grow));

      // ---- panel III: rises in; the moon rises behind the rack ----
      const cIn = easeOut(span(p, ...T.cIn));
      const pushT = span(p, ...T.push);
      // a dolly-in that keeps accelerating, so it reads as the camera falling into the light
      const push = pushT * pushT;
      const aim = easeInOut(pushT);
      place(C, wide.x, wide.y + (1 - cIn) * (H - wide.y + 40), ` rotateX(${((1 - cIn) * -18).toFixed(2)}deg)`);
      const flood = easeInOut(span(p, ...T.flood));
      show(C, cIn > 0 && flood < 1);
      const cc = cam(cCam, SCENE, wide.w, wide.h, 1 + 1.6 * push, lerp(SCENE.fx, LED.x, aim), lerp(SCENE.fy, LED.y, aim));
      const rise = easeOut(span(p, ...T.moonRise));
      moon.style.transform = `translate3d(0,${((1 - rise) * cc.h * 0.62).toFixed(1)}px,0)`;
      led.style.opacity = String(span(p, ...T.led));
      const t2 = easeOut(span(p, ...T.term2In));
      place(
        term2,
        wide.w - insetW + Math.min(insetW * 0.22, edge - wide.x - wide.w - 8) + (1 - t2) * (W - wide.x - wide.w + insetW * 1.3),
        wide.h * (portrait ? 0.56 : 0.36),
        ` rotate(${((1 - t2) * 10 + 2).toFixed(2)}deg)`,
      );
      show(term2, t2 > 0);

      // ---- the status light: a disc laid over it, which grows until it floods the page ----
      if (cIn >= 1 && p >= T.flood[0]) {
        const cx = wide.x + cc.x + LED.x * cc.w;
        const cy = wide.y + cc.y + LED.y * cc.h;
        const r0 = LED.r * cc.w;
        const far = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy)) + 4;
        const r = lerp(r0, far, flood);
        disc.style.width = r * 2 + "px";
        disc.style.height = r * 2 + "px";
        place(disc, cx - r, cy - r);
        show(disc, flood < 1);
      } else show(disc, false);
      show(floodEl, flood >= 1);
      const oi = easeOut(span(p, ...T.outro));
      outroEl.style.opacity = String(oi);
      outroEl.style.transform = `translate3d(0,${((1 - oi) * 24).toFixed(1)}px,0)`;
      show(outroEl, oi > 0);
      outroEl.inert = oi < 0.5;

      // ---- captions type themselves ----
      capRefs.current.forEach((el, i) => {
        const span_ = typedRefs.current[i];
        if (!el || !span_) return;
        const [a, b] = T.cap[i];
        let t = span(p, a, b);
        if (i === 0) t = Math.max(t, span(enter, 0.7, 1));
        // the second panel's captions wait until the close-up has become the panel
        if (i === 2 || i === 3) t = grow >= 1 ? t : 0;
        const text = captions[i];
        const n = typed(text.length, t);
        if (span_.dataset.n !== String(n)) {
          span_.dataset.n = String(n);
          span_.textContent = text.slice(0, n);
        }
        const caret = span_.nextElementSibling as HTMLElement | null;
        if (caret) caret.style.display = t > 0 && t < 1 ? "inline-block" : "none";
        show(el, t > 0);
      });

      // ---- page number, like the corner of a printed page; and the hint ----
      const page = p < T.aOut[1] ? 0 : p < T.cIn[0] ? 1 : 2;
      const pn = pageNoRef.current;
      if (pn) {
        if (pn.dataset.page !== String(page)) {
          pn.dataset.page = String(page);
          pn.textContent = `Vol. I · p. ${page + 1} / 3 · ${ROMAN[page]}`;
        }
        pn.style.opacity = String(open * (1 - span(p, T.flood[0], T.flood[0] + 0.02)));
      }
      if (hintRef.current) hintRef.current.style.opacity = String(span(enter, 0.8, 1) * (1 - span(p, 0.005, 0.03)));
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ({ target, enter } = read());
      // a little smoothing so wheel steps glide, kept short so the comic never trails the scroll
      p += (target - p) * damp(dt, 0.07);
      if (Math.abs(target - p) < 0.0002) p = target;
      if (dirty || p !== lastP || enter !== lastEnter) {
        draw();
        dirty = false;
        lastP = p;
        lastEnter = enter;
      }
      raf = requestAnimationFrame(frame);
    };

    // run only while the section is on screen
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        if (e.isIntersecting) {
          ({ target, enter } = read());
          p = target;
          last = performance.now();
          dirty = true;
          raf = requestAnimationFrame(frame);
        }
      },
      { rootMargin: "100px 0px" },
    );
    io.observe(section);
    draw();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [still, captions, photos]);

  const sr = (
    <div className="sr-only">
      <h2>{label}</h2>
      <ol>
        {captions.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
    </div>
  );

  const photo = (ph: ComicPhoto, sizes: string, className?: string) => (
    <Image src={ph.src} alt="" fill sizes={sizes} className={cn("isc-photo", className)} />
  );

  if (still) {
    const at = (left: string | null, top: string | null, right: string | null = null, bottom: string | null = null) => ({
      left: left ?? "auto",
      top: top ?? "auto",
      right: right ?? "auto",
      bottom: bottom ?? "auto",
    });
    return (
      // keyed apart from the animated version: React must not reuse panels the animation has styled
      <section key="still" id="how-i-work" aria-label={label} className="bg-paper">
        {sr}
        <div aria-hidden className="container-page py-16">
          <div className="isc-sheet">
            <div className="isc-tone [grid-area:a]">
              {photo(photos.wide, "90vw", "object-[50%_40%]")}
              <p className="isc-title text-[clamp(3rem,10vw,8rem)]" style={{ left: "auto", right: "5%", top: "6%" }}>
                {Array.from(name).map((c, i) => (
                  <span key={i} className="isc-title-ch" style={{ opacity: 1 }}>
                    {c}
                  </span>
                ))}
              </p>
              <p className="isc-cap" style={at("3%", "5%")}>{captions[0]}</p>
              <p className="isc-cap" style={at("3%", null, null, "5%")}>{captions[1]}</p>
            </div>
            <div className="isc-tone [grid-area:b]">
              {photo(photos.face, "45vw", "object-[50%_30%]")}
              <p className="isc-cap" style={at("4%", "4%")}>{captions[2]}</p>
              <p className="isc-cap" style={at(null, null, "4%", "4%")}>{captions[3]}</p>
            </div>
            <div className="[grid-area:c]">
              <RackScene />
              <p className="isc-cap" style={at("3%", "5%")}>{captions[4]}</p>
              <p className="isc-cap" style={at("3%", null, null, "5%")}>{captions[5]}</p>
              <div className="absolute bottom-[22%] right-[4%] w-[min(16rem,60%)]">
                <Terminal lines={terminals.second} className="!relative !visible" />
              </div>
            </div>
          </div>
        </div>
        <div className="halftone bg-flood pb-8 pt-20 text-flood-ink">
          <OutroContent outro={outro} />
        </div>
      </section>
    );
  }

  return (
    <section key="motion" ref={sectionRef} id="how-i-work" aria-label={label} className="relative h-[560svh] bg-paper">
      {sr}
      <div ref={stageRef} className="isc-stage sticky top-0 h-svh overflow-hidden">
        <div aria-hidden className="absolute inset-0">
          {/* Panel I: the road into the mountains */}
          <div ref={aRef} className="isc-panel" style={{ zIndex: 7 }}>
            <div className="isc-frame isc-tone">
              <div className="isc-cam">{photo(photos.wide, "(min-width: 1024px) 80vw, 95vw")}</div>
              <p className="isc-title">
                {Array.from(name).map((c, i) => (
                  <span key={i} className="isc-title-ch">
                    {c}
                  </span>
                ))}
              </p>
            </div>
            <Terminal lines={terminals.first} />
            <Caption text={captions[0]} capRef={(el) => void (capRefs.current[0] = el)} typedRef={(el) => void (typedRefs.current[0] = el)} />
            <Caption text={captions[1]} capRef={(el) => void (capRefs.current[1] = el)} typedRef={(el) => void (typedRefs.current[1] = el)} />
          </div>

          {/* Panel II: the close-up (starts life as an inset in panel I) */}
          <div ref={bRef} className="isc-panel" style={{ zIndex: 8 }}>
            <div className="isc-frame isc-face isc-tone">
              <div className="isc-cam">{photo(photos.face, "(min-width: 1024px) 45vw, 95vw")}</div>
            </div>
            <Caption text={captions[2]} capRef={(el) => void (capRefs.current[2] = el)} typedRef={(el) => void (typedRefs.current[2] = el)} />
            <Caption text={captions[3]} capRef={(el) => void (capRefs.current[3] = el)} typedRef={(el) => void (typedRefs.current[3] = el)} />
          </div>

          {/* Panel III: the rack under the moon */}
          <div ref={cRef} className="isc-panel" style={{ zIndex: 9 }}>
            <div className="isc-frame">
              <div className="isc-cam">
                <RackScene />
              </div>
            </div>
            <Terminal lines={terminals.second} />
            <Caption text={captions[4]} capRef={(el) => void (capRefs.current[4] = el)} typedRef={(el) => void (typedRefs.current[4] = el)} />
            <Caption text={captions[5]} capRef={(el) => void (capRefs.current[5] = el)} typedRef={(el) => void (typedRefs.current[5] = el)} />
          </div>

          <div ref={discRef} className="isc-disc halftone bg-flood" />
          <div ref={floodRef} className="isc-flood halftone bg-flood" />

          <p
            ref={pageNoRef}
            className="absolute bottom-3 left-4 z-30 sm:left-8 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-2 opacity-0"
          >
            Vol. I · p. 1 / 3 · I
          </p>
          <p
            ref={hintRef}
            className="pointer-events-none absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full bg-ink px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-paper opacity-0"
          >
            Scroll to read ↓
          </p>
        </div>

        {/* the heading the light floods into: the top 56svh of the stage */}
        <div ref={outroRef} className="absolute inset-x-0 top-0 z-50 flex h-[56svh] flex-col justify-end pb-8 text-flood-ink" style={{ visibility: "hidden", opacity: 0 }}>
          <OutroContent outro={outro} />
        </div>
      </div>
    </section>
  );
}
