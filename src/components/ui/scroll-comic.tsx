"use client";

/**
 * Scroll comic, adapted from the "Inkwell" scroll comic: one comic page that tells how I work, driven
 * by the page's own scroll (a sticky stage inside a tall section, no nested scroller).
 *
 * The camera starts close on panel one and pulls back to the whole page; terminal insets slide in;
 * captions type themselves as you scroll; my face grows out of an inset into panel two; a moon rises
 * behind a server rack in panel three; then the camera pushes into the rack's orange status light,
 * which floods the screen into the outro.
 *
 * Every frame is a function of scroll progress, so scrolling back plays it in reverse. Under reduced
 * motion the page is shown complete and still, with the outro as an ordinary block below it.
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  domAnimation,
  LazyMotion,
  m,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import Image from "@/components/ui/image";
import { cn } from "@/lib/utils";

export type ComicCaption = { text: string; at: [number, number] };
export type ScrollComicProps = {
  /** Accessible name for the section. */
  label: string;
  title: string;
  photos: { wide: { src: string; alt: string }; face: { src: string; alt: string } };
  captions: {
    open: string;
    walk: string;
    page: string;
    intro: string;
    build: string;
    light: string;
  };
  terminals: { first: string[]; second: string[] };
  /**
   * What the light floods into: the heading of the next chapter. The section after the comic should
   * continue on the same orange (FLOOD) and, with motion allowed, pull itself up by the 44svh of the
   * stage below the heading (the heading takes the top 56svh), so its content rises in right under
   * the heading while the stage is still pinned, and never over it.
   */
  outro: { eyebrow: string; title: ReactNode; link: { label: string; href: string } };
};

/** The colour the status light floods the screen with (the --flood token: orange, rust in dark). SelectedWork uses it too. */
const FLOOD = "rgb(var(--flood))";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const span = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const useLayoutSafe = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** How far the camera pushes into the status light before the flood takes over. */
const MAX_PUSH = 12;

/** Scroll-progress beats, all in [0, 1]. */
const T = {
  pullBack: [0, 0.14],
  open: [0.02, 0.13],
  term1: [0.14, 0.22],
  walk: [0.17, 0.26],
  face: [0.27, 0.43],
  page: [0.29, 0.36],
  intro: [0.37, 0.48],
  term2: [0.44, 0.52],
  moon: [0.5, 0.68],
  build: [0.53, 0.62],
  led: [0.62, 0.66],
  light: [0.64, 0.73],
  push: [0.72, 0.9],
  // Done before the next section starts rising in under the heading (at about 0.89 of the scroll).
  flood: [0.82, 0.87],
} as const;

/* ------------------------------ typed caption ------------------------------ */

function Caption({
  progress,
  text,
  at,
  still,
  className,
}: {
  progress: MotionValue<number>;
  text: string;
  at: readonly [number, number];
  still: boolean;
  className?: string;
}) {
  const [n, setN] = useState(still ? text.length : 0);
  useMotionValueEvent(progress, "change", (p) => {
    if (still) return;
    const next = Math.round(span(p, at[0], at[1]) * text.length);
    setN((prev) => (prev === next ? prev : next));
  });
  if (n === 0) return null;
  return (
    <p
      className={cn(
        "absolute z-10 max-w-[min(18rem,70%)] border-2 border-[#15171a] bg-[#f4efe4] px-2.5 py-1.5 font-mono text-[10px] leading-snug text-[#15171a] shadow-[3px_3px_0_#15171a] sm:text-[11.5px] lg:text-[13px]",
        className,
      )}
    >
      {text.slice(0, n)}
      {n < text.length && <span className="ml-px inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-[#c2410c]" />}
    </p>
  );
}

/* ------------------------------ terminal inset ------------------------------ */

function Terminal({ lines, x, className }: { lines: string[]; x: MotionValue<string>; className?: string }) {
  return (
    <m.div
      style={{ x }}
      className={cn(
        "absolute z-10 w-[min(15rem,52%)] overflow-hidden rounded-md border-2 border-[#15171a] bg-[#111315] font-mono text-[9px] leading-relaxed text-[#ece9e2] shadow-[4px_4px_0_#15171a] sm:text-[11px]",
        className,
      )}
    >
      <div className="flex gap-1 border-b border-white/10 px-2 py-1.5">
        <span className="size-1.5 rounded-full bg-[#fb923c]" />
        <span className="size-1.5 rounded-full bg-white/30" />
        <span className="size-1.5 rounded-full bg-white/30" />
      </div>
      <div className="space-y-0.5 px-2.5 py-2">
        {lines.map((l, i) => (
          <p key={i} className={l.startsWith("$") ? "text-[#fdba74]" : l.includes("complete") ? "text-[#86efac]" : "text-white/70"}>
            {l}
          </p>
        ))}
      </div>
    </m.div>
  );
}

/* ------------------------------ panel three: the rack under the moon ------------------------------ */

function RackScene({ moonY, ledOn, ledRef }: { moonY: MotionValue<string>; ledOn: MotionValue<number>; ledRef: React.Ref<HTMLSpanElement> }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[linear-gradient(to_bottom,#0c1417,#16282d_62%,#1d353b)]">
      {/* stars */}
      <svg aria-hidden className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 100 100">
        {[
          [8, 12], [22, 6], [35, 18], [48, 9], [63, 14], [77, 5], [90, 16], [14, 30], [84, 28], [56, 26], [28, 38], [94, 40],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 0.35 : 0.55} fill="#ece9e2" opacity={i % 2 ? 0.5 : 0.85} />
        ))}
      </svg>
      {/* moon, rising behind the rack */}
      <m.span style={{ y: moonY }} className="absolute left-[30%] top-[10%] block aspect-square w-[34%] rounded-full bg-[radial-gradient(circle_at_38%_35%,#f7f1e3,#e5dcc8_60%,#cfc3a8)] shadow-[0_0_60px_10px_rgba(247,241,227,0.18)]">
        <span className="absolute left-[22%] top-[30%] size-[14%] rounded-full bg-[#d9cdb2]" />
        <span className="absolute left-[58%] top-[55%] size-[10%] rounded-full bg-[#d9cdb2]" />
        <span className="absolute left-[44%] top-[18%] size-[7%] rounded-full bg-[#d9cdb2]" />
      </m.span>
      {/* hills */}
      <svg aria-hidden className="absolute inset-x-0 bottom-0 h-[38%] w-full" preserveAspectRatio="none" viewBox="0 0 100 40">
        <path d="M0 18 Q20 8 38 16 T72 12 T100 17 V40 H0Z" fill="#0f1d21" />
        <path d="M0 28 Q25 20 50 26 T100 24 V40 H0Z" fill="#0a1316" />
      </svg>
      {/* steps */}
      <div className="absolute bottom-0 left-1/2 w-[62%] -translate-x-1/2">
        <div className="mx-auto h-[0.6rem] w-[70%] bg-[#2a3134] sm:h-3" />
        <div className="mx-auto h-[0.6rem] w-[85%] bg-[#22292c] sm:h-3" />
        <div className="h-[0.6rem] w-full bg-[#1a2023] sm:h-3" />
      </div>
      {/* the rack */}
      <div className="absolute bottom-[1.8rem] left-1/2 h-[58%] w-[24%] -translate-x-1/2 rounded-t-sm border border-white/10 bg-[#0b0d0f] p-[6%] shadow-[0_0_40px_rgba(0,0,0,0.6)] sm:bottom-9">
        <div className="flex h-full flex-col justify-between">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="relative h-[9%] rounded-[1px] bg-[#1a1d21]">
              <span className="absolute left-[8%] top-1/2 h-px w-[46%] -translate-y-1/2 bg-white/10" />
              <span className={cn("absolute right-[10%] top-1/2 size-[3px] -translate-y-1/2 rounded-full", i % 3 === 1 ? "bg-[#4ade80]/70" : "bg-white/20")} />
            </div>
          ))}
        </div>
        {/* the status light the camera pushes into */}
        <m.span
          ref={ledRef}
          style={{ opacity: ledOn }}
          className="absolute left-1/2 top-[41%] block size-3 -translate-x-1/2 rounded-full bg-[#fb923c] shadow-[0_0_10px_3px_rgba(251,146,60,0.7)] sm:size-4"
        />
      </div>
    </div>
  );
}

/* ------------------------------ outro ------------------------------ */

/**
 * The heading the light floods into. With motion it sits in the top 56svh of the pinned stage,
 * so the next section's content can rise in right beneath it; still, it is an ordinary block.
 * The title is a paragraph, not a heading: the next section names itself for assistive technology.
 */
function Outro({ outro, still }: { outro: ScrollComicProps["outro"]; still?: boolean }) {
  return (
    <div
      className={cn(
        "text-flood-ink",
        // with motion the flood layer behind it already paints the orange
        still ? "halftone pb-8 pt-20" : "absolute inset-x-0 top-0 flex h-[56svh] flex-col justify-end pb-8",
      )}
      style={still ? { backgroundColor: FLOOD } : undefined}
    >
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
    </div>
  );
}

/* ------------------------------ the page ------------------------------ */

function ComicPage({
  props,
  progress,
  still,
  pageRef,
  ledRef,
  origin,
  scale,
  ...rest
}: {
  props: ScrollComicProps;
  progress: MotionValue<number>;
  still: boolean;
  pageRef?: React.Ref<HTMLDivElement>;
  ledRef?: React.Ref<HTMLSpanElement>;
  origin: string;
  scale: MotionValue<number> | number;
  visibility?: MotionValue<string>;
  layer?: boolean;
}) {
  const { captions, photos, terminals, title } = props;
  const { visibility, layer } = rest;
  const term1X = useTransform(progress, (p) => (still ? "0%" : `${(1 - easeOut(span(p, ...T.term1))) * 140}%`));
  const term2X = useTransform(progress, (p) => (still ? "0%" : `${(1 - easeOut(span(p, ...T.term2))) * -140}%`));
  const faceClip = useTransform(progress, (p) => {
    const t = still ? 1 : easeInOut(span(p, ...T.face));
    // grows from a small inset in the lower right of the panel to the full panel
    return `inset(${lerp(52, 0, t)}% ${lerp(8, 0, t)}% ${lerp(10, 0, t)}% ${lerp(54, 0, t)}% round ${lerp(6, 0, t)}px)`;
  });
  const faceScale = useTransform(progress, (p) => (still ? 1 : lerp(1.25, 1, easeInOut(span(p, ...T.face)))));
  const moonY = useTransform(progress, (p) => (still ? "0%" : `${lerp(120, 0, easeOut(span(p, ...T.moon)))}%`));
  const ledOn = useTransform(progress, (p) => (still ? 1 : span(p, ...T.led)));
  const cap = (text: string, at: readonly [number, number], className: string) => (
    <Caption progress={progress} text={text} at={at} still={still} className={className} />
  );

  return (
    <m.div
      ref={pageRef}
      style={{ scale, transformOrigin: origin, ...(visibility ? { visibility } : {}), willChange: layer ? "transform" : "auto" }}
      className="sc-page grid gap-2 bg-[#15171a] p-2 sm:gap-2.5 sm:p-2.5"
    >
      {/* panel one: the road into the mountains */}
      <div className="relative overflow-hidden bg-[#d8d2c4] [grid-area:a]">
        <Image
          src={photos.wide.src}
          alt=""
          fill
          sizes="(min-width: 1024px) 80vw, 95vw"
          className="object-cover object-[50%_38%] [filter:grayscale(1)_contrast(1.3)_sepia(0.18)_brightness(1.04)]"
        />
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(transparent_55%,rgba(21,23,26,0.35))]" />
        <p aria-hidden className="display absolute right-[6%] top-[8%] z-10 text-[clamp(2.4rem,9vw,8rem)] italic leading-none text-[#15171a] mix-blend-multiply">
          {title}
        </p>
        {cap(captions.open, T.open, "left-[3%] top-[5%]")}
        {cap(captions.walk, T.walk, "bottom-[5%] left-[3%]")}
        <Terminal lines={terminals.first} x={term1X} className="bottom-[6%] right-[3%]" />
      </div>

      {/* panel two: looking up */}
      <div className="relative overflow-hidden bg-[#f4efe4] [grid-area:b]">
        <m.div style={{ clipPath: faceClip }} className="absolute inset-0">
          <m.div style={{ scale: faceScale }} className="absolute inset-0">
            <Image
              src={photos.face.src}
              alt=""
              fill
              sizes="(min-width: 1024px) 40vw, 50vw"
              className="object-cover object-[50%_30%] [filter:grayscale(1)_contrast(1.35)_sepia(0.15)]"
            />
          </m.div>
        </m.div>
        {cap(captions.page, T.page, "left-[4%] top-[5%]")}
        {cap(captions.intro, T.intro, "bottom-[5%] right-[4%]")}
        <Terminal lines={terminals.second} x={term2X} className="left-[4%] top-[28%]" />
      </div>

      {/* panel three: the rack under the moon */}
      <div className="relative overflow-hidden [grid-area:c]">
        <RackScene moonY={moonY} ledOn={ledOn} ledRef={ledRef ?? null} />
        {cap(captions.build, T.build, "left-[4%] top-[5%]")}
        {cap(captions.light, T.light, "bottom-[5%] right-[4%]")}
      </div>
    </m.div>
  );
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Sum of offsets from `el` up to `root`: the element's place in the page before any transform. */
function offsetWithin(el: HTMLElement, root: HTMLElement) {
  let x = el.offsetWidth / 2;
  let y = el.offsetHeight / 2;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

export default function ScrollComic(props: ScrollComicProps) {
  const reduce = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const ledRef = useRef<HTMLSpanElement>(null);
  const [led, setLed] = useState("78% 72%");
  const [outroOn, setOutroOn] = useState(false);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  // A little smoothing so wheel steps glide, kept stiff so the comic never trails the scroll
  // (a soft spring made scrolling back up feel laggy).
  const progress = useSpring(scrollYProgress, { stiffness: 700, damping: 70, mass: 0.3, restDelta: 0.0005 });

  // Where the status light sits in the untransformed page: the origin of the push-in.
  useLayoutSafe(() => {
    const page = pageRef.current;
    const light = ledRef.current;
    if (!page || !light) return;
    const measure = () => {
      const { x, y } = offsetWithin(light, page);
      setLed(`${x}px ${y}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(page);
    return () => ro.disconnect();
  }, [reduce]);

  // Pull back from panel one, then hold at 1, then push into the light. The origin switches only
  // while the scale is exactly 1, so the switch never shows.
  const scale = useTransform(progress, (p) => {
    if (p < T.pullBack[1]) return lerp(2.1, 1, easeInOut(span(p, ...T.pullBack)));
    if (p < T.push[0]) return 1;
    // Capped: the flood covers the rest. Scaling the page (photos and filters) by hundreds made
    // every frame of the push, and of scrolling back up through it, a huge repaint.
    return Math.exp(Math.log(MAX_PUSH) * Math.pow(span(p, ...T.push), 2.2));
  });
  const [origin, setOrigin] = useState("64% 34%");
  // During the push the page is its own GPU layer, so zooming scales a texture instead of
  // repainting the photos; outside it the page stays sharp.
  const [pushing, setPushing] = useState(false);
  useMotionValueEvent(progress, "change", (p) => {
    const next = p < 0.5 ? "64% 34%" : led;
    setOrigin((o) => (o === next ? o : next));
    const on = p > T.flood[0] + 0.02;
    setOutroOn((v) => (v === on ? v : on));
    const push = p > T.push[0] - 0.01;
    setPushing((v) => (v === push ? v : push));
  });
  useEffect(() => {
    if (progress.get() >= 0.5) setOrigin(led);
  }, [led, progress]);
  const flood = useTransform(progress, (p) => span(p, ...T.flood));
  // Once the flood is opaque the page under it is not drawn at all.
  const pageVisibility = useTransform(flood, (f): string => (f >= 0.999 ? "hidden" : "visible"));

  const sr = (
    <div className="sr-only">
      <h2>{props.label}</h2>
      <ol>
        {Object.values(props.captions).map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
    </div>
  );

  if (reduce) {
    return (
      <LazyMotion features={domAnimation}>
        <section id="how-i-work" aria-label={props.label} className="bg-paper">
          {sr}
          <div aria-hidden className="container-page flex justify-center py-16">
            <ComicPage props={props} progress={scrollYProgress} still origin="50% 50%" scale={1} />
          </div>
          <Outro outro={props.outro} still />
        </section>
      </LazyMotion>
    );
  }

  return (
    <LazyMotion features={domAnimation}>
      <section ref={sectionRef} id="how-i-work" aria-label={props.label} className="relative h-[560svh] bg-paper">
        {sr}
        <div className="sticky top-0 flex h-svh items-center justify-center overflow-hidden pt-16">
          <div aria-hidden className="contents">
            <ComicPage
              props={props}
              progress={progress}
              still={false}
              pageRef={pageRef}
              ledRef={ledRef}
              origin={origin}
              scale={scale}
              visibility={pageVisibility}
              layer={pushing}
            />
          </div>
          <m.div
            style={{ opacity: flood, backgroundColor: FLOOD }}
            className={cn("halftone absolute inset-0 z-20", !outroOn && "pointer-events-none")}
            {...({ inert: outroOn ? undefined : "" } as object)}
          >
            <Outro outro={props.outro} />
          </m.div>
          <ScrollHint progress={progress} />
        </div>
      </section>
    </LazyMotion>
  );
}

function ScrollHint({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(progress, [0, 0.04], [1, 0]);
  return (
    <m.p
      aria-hidden
      style={{ opacity }}
      className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-full bg-ink px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-paper"
    >
      Scroll to read ↓
    </m.p>
  );
}

export type { ReactNode };
