"use client";

/**
 * Editorial hero, adapted from the "Elias" author hero for a DevOps portfolio.
 *
 * - A giant two-line name, set letter by letter, with a cut-out portrait standing over it.
 * - A book card: the latest essays as code-built hardcovers (turn toward the mouse, open on click).
 * - A note to the next on-call that types itself, gets stamped, sealed and postmarked "Prod".
 * - On a wide screen with a mouse: depth parallax, an ink cursor and an ink spotlight that shows the
 *   name in outline and the portrait in duotone.
 * - Once per session, a short ink splash that draws the name and opens onto the page.
 *
 * Layout and entrance are CSS (editorial-hero.css), so the server render is already the final
 * layout and nothing waits for hydration. Motion is used only where the pointer drives it.
 * Everything honours prefers-reduced-motion.
 */

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import {
  animate,
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionStyle } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { SocialPeek, type Platform } from "@/components/ui/social-peek";
import RecruiterNote from "@/components/recruiter/RecruiterNote";
import RecruiterSwitch from "@/components/recruiter/RecruiterSwitch";
import SearchButton from "@/components/search/SearchButton";
import TerminalToggle from "@/components/TerminalToggle";
import { optimizedImageUrl } from "@/lib/image-loader";
import "./editorial-hero.css";

/* ------------------------------ props ------------------------------ */

export type HeroNavItem = { label: string; href: string };
export type HeroBook = {
  title: string;
  /** Short label under the card ("Latest essay"). */
  label: string;
  /** Topic shown beside the label and on the cover's art. */
  topic: string;
  art: "shield" | "blocks" | "pulse" | "nodes" | "pipeline";
  /** Opening text shown on the first page when the book is opened. */
  text: string;
  href: string;
  date: string;
};
export type HeroLetter = {
  eyebrow: string;
  greeting: string;
  stamp: string;
  postmark: string;
  seal: string;
  sealing: string;
  counter: string;
  messages: string[];
};
export type EditorialHeroProps = {
  name: { first: string; last: string };
  roles: string[];
  headline: string[];
  description: string;
  status: { label: string; detail: string };
  nav: { left: HeroNavItem[]; right: HeroNavItem[]; cta: HeroNavItem };
  actions: { primary: HeroNavItem; secondary: HeroNavItem };
  portrait: { src: string; alt: string; width: number; height: number };
  books: HeroBook[];
  letter: HeroLetter;
  socials: HeroNavItem[];
  /** Contributions in the last year, for the GitHub hover card. */
  githubTotal?: number;
};

/* ------------------------------ helpers ------------------------------ */

const EASE = [0.16, 1, 0.3, 1] as const;
const MEDIA = {
  fine: "(hover: hover) and (pointer: fine)",
  wide: "(min-width: 1024px) and (min-aspect-ratio: 5/4)",
  reduce: "(prefers-reduced-motion: reduce)",
};

function useMedia(query: string) {
  const subscribe = useCallback(
    (cb: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const d = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/** Runs before paint (it is in the server HTML): turns the splash on once per session. */
// The splash and the entrance play on a first visit only. A visit within the last week (remembered
// in localStorage, so new tabs count too) starts on the finished hero: html.eh-seen. Runs before
// paint, so nothing flashes from hidden to shown. Reduced motion and crawlers never get the splash.
const SPLASH_SCRIPT = `try{var h=document.documentElement,n=Date.now(),l=+localStorage.getItem("eh-seen")||0,s=n-l<6048e5;if(s)h.classList.add("eh-seen");localStorage.setItem("eh-seen",String(n));if(!s&&!sessionStorage.getItem("eh-splash")&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!/bot|crawl|spider|lighthouse|headless/i.test(navigator.userAgent)){h.classList.add("eh-splash-on");sessionStorage.setItem("eh-splash","1")}}catch(e){}`;

/* ------------------------------ name ------------------------------ */

/**
 * One line of the name, split into letters so each can rise inside its own mask. Splitting drops the
 * font's kerning, so each pair's kerning is measured once the font is ready and given back as margin.
 */
function MaskedWord({
  text,
  delay,
  reverse = false,
  above = false,
}: {
  text: string;
  delay: number;
  reverse?: boolean;
  above?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [kern, setKern] = useState<number[]>([]);
  useEffect(() => {
    let alive = true;
    document.fonts?.ready.then(() => {
      const el = ref.current;
      const ctx = document.createElement("canvas").getContext("2d");
      if (!alive || !el || !ctx) return;
      const st = getComputedStyle(el);
      ctx.font = `${st.fontWeight} 100px ${st.fontFamily}`;
      const w = (s: string) => ctx.measureText(s).width;
      const up = text.toUpperCase();
      setKern(
        [...up].map((c, i) =>
          up[i + 1] ? (w(c + up[i + 1]) - w(c) - w(up[i + 1])) / 100 : 0,
        ),
      );
    });
    return () => {
      alive = false;
    };
  }, [text]);
  const letters = [...text];
  return (
    <span ref={ref} aria-hidden className="inline-block whitespace-nowrap">
      {letters.map((c, i) => {
        const order = reverse ? letters.length - 1 - i : i;
        return (
          <span
            key={i}
            className={above ? "eh-mask eh-from-above" : "eh-mask"}
            style={kern[i] ? { marginRight: `${kern[i]}em` } : undefined}
          >
            <span style={d(delay + order * 0.055)}>{c}</span>
          </span>
        );
      })}
    </span>
  );
}

/* ------------------------------ filters ------------------------------ */

function InkFilters() {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden
      focusable="false"
      className="absolute"
    >
      <filter id="eh-duotone" colorInterpolationFilters="sRGB">
        <feColorMatrix
          type="matrix"
          values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"
        />
        <feComponentTransfer>
          <feFuncR type="table" tableValues="0.082 0.25 0.76 0.965" />
          <feFuncG type="table" tableValues="0.09 0.215 0.255 0.953" />
          <feFuncB type="table" tableValues="0.102 0.195 0.047 0.925" />
        </feComponentTransfer>
      </filter>
      <filter id="eh-outline">
        <feMorphology
          in="SourceAlpha"
          operator="erode"
          radius="2"
          result="inside"
        />
        <feComposite in="SourceGraphic" in2="inside" operator="out" />
      </filter>
    </svg>
  );
}

/* ------------------------------ ink cursor ------------------------------ */

/**
 * dot: a plain ink dot. link: a ring around the dot. label: a small inked tag beside the pointer
 * saying what a click does there, set by the nearest [data-cursor] ("Open", "Stamp", "Send"...).
 */
type CursorMode = "dot" | "link" | "label";
const TRAIL = { stiffness: 420, damping: 34, mass: 0.5 };
/** How long one click's ink burst lasts (ms); the CSS animation matches it. */
const BURST_MS = 420;

function InkCursor() {
  const root = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<CursorMode>("dot");
  const [label, setLabel] = useState("");
  const [down, setDown] = useState(false);
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([]);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const visible = useMotionValue(0);
  const tx = useSpring(x, TRAIL);
  const ty = useSpring(y, TRAIL);
  useEffect(() => {
    const hero = root.current?.parentElement;
    if (!hero) return;
    let last: { x: number; y: number } | null = null;
    let seq = 0;
    // What is under the pointer decides the cursor. Read from the point, not the event target, so
    // a scroll (the page moves, the mouse does not) and a click (the label changes) re-read it too.
    const read = (cx: number, cy: number, jump = false) => {
      const r = hero.getBoundingClientRect();
      const inside = cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
      x.set(cx - r.left);
      y.set(cy - r.top);
      if (jump) {
        tx.jump(cx - r.left);
        ty.jump(cy - r.top);
      }
      const t = inside ? document.elementFromPoint(cx, cy) : null;
      if (!t || !hero.contains(t)) {
        visible.set(0);
        return;
      }
      visible.set(1);
      const tagged = t.closest<HTMLElement>("[data-cursor]");
      const text = tagged?.dataset.cursor ?? "";
      setLabel((l) => (text && text !== l ? text : l));
      setMode(text ? "label" : t.closest("a, button, [role='button'], summary, label") ? "link" : "dot");
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const first = !last;
      last = { x: e.clientX, y: e.clientY };
      read(e.clientX, e.clientY, first);
    };
    const leave = () => {
      last = null;
      visible.set(0);
      setDown(false);
    };
    const reread = () => last && read(last.x, last.y);
    const press = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      setDown(true);
      const r = hero.getBoundingClientRect();
      const id = ++seq;
      setBursts((b) => [...b.slice(-3), { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
      window.setTimeout(() => setBursts((b) => b.filter((p) => p.id !== id)), BURST_MS);
    };
    const release = () => setDown(false);
    // a click can change what the thing under the pointer does (open, close, stamp, send)
    const click = () => requestAnimationFrame(reread);
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerleave", leave);
    hero.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    hero.addEventListener("click", click);
    window.addEventListener("scroll", reread, { passive: true });
    return () => {
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
      hero.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      hero.removeEventListener("click", click);
      window.removeEventListener("scroll", reread);
    };
  }, [x, y, tx, ty, visible]);
  return (
    <div
      ref={root}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[60] overflow-hidden"
    >
      {bursts.map((b) => (
        <span key={b.id} className="eh-cursor-burst" style={{ left: b.x, top: b.y }}>
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} style={{ "--a": `${i * 45 + 22.5}deg` } as CSSProperties} />
          ))}
        </span>
      ))}
      <m.div className="absolute left-0 top-0" style={{ x: tx, y: ty, opacity: visible }}>
        {/* the ring: links and buttons */}
        <m.div
          className="eh-cursor-ring"
          animate={{
            scale: mode === "link" ? (down ? 0.8 : 1) : 0.3,
            opacity: mode === "link" ? 1 : 0,
          }}
          transition={{ duration: 0.3, ease: EASE }}
        />
        {/* the tag: says what a click does here, set beside the pointer so it hides nothing */}
        <m.div
          className="eh-cursor-tag"
          initial={false}
          animate={
            mode === "label"
              ? { scale: down ? 0.92 : 1, opacity: 1, rotate: -4 }
              : { scale: 0.4, opacity: 0, rotate: -12 }
          }
          transition={{ duration: 0.3, ease: EASE }}
        >
          {label}
        </m.div>
      </m.div>
      <m.div className="absolute left-0 top-0" style={{ x, y, opacity: visible }}>
        <m.div
          className="eh-cursor-dot"
          animate={{ scale: down ? 0.7 : mode === "dot" ? 1 : mode === "link" ? 0.55 : 0.8 }}
          transition={{ duration: 0.2, ease: EASE }}
        />
      </m.div>
    </div>
  );
}

/* ------------------------------ splash ------------------------------ */

function Splash({
  name,
  roles,
}: {
  name: EditorialHeroProps["name"];
  roles: string[];
}) {
  // The splash is pure CSS; this only cleans up after it and lets a key or click skip it.
  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("eh-splash-on")) return;
    const end = () => {
      html.classList.remove("eh-splash-on");
      html.classList.remove("eh-skip");
    };
    const skip = () => {
      html.classList.add("eh-skip");
      window.setTimeout(end, 50);
    };
    // The splash is over in 1.4 s (see editorial-hero.css): a first impression, not a wait.
    const t = window.setTimeout(end, 1450);
    window.addEventListener("keydown", skip, { once: true });
    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("wheel", skip, { once: true, passive: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("wheel", skip);
    };
  }, []);
  const lines = (cls: string, fill1: string, fill2: string, stroke = false) => (
    <g className={cls} textAnchor="middle">
      <text
        x={500}
        y={255}
        fontSize={300}
        {...(stroke ? { stroke: fill1 } : { fill: fill1 })}
      >
        {name.first.toUpperCase()}
      </text>
      <text
        x={500}
        y={424}
        fontSize={196}
        {...(stroke ? { stroke: fill2 } : { fill: fill2 })}
      >
        {name.last.toUpperCase()}
      </text>
    </g>
  );
  return (
    <div className="eh-splash" aria-hidden>
      <p className="eh-splash-roles">
        {roles.map((r, i) => (
          <Fragment key={r}>
            {i > 0 && <span className="text-[#fb923c]">/</span>}
            <span>{r}</span>
          </Fragment>
        ))}
      </p>
      <svg viewBox="0 23 1000 414">
        {lines("eh-splash-outline", "#fb923c", "#f6f3ec", true)}
        {lines("eh-splash-fill", "#fb923c", "#f6f3ec")}
      </svg>
    </div>
  );
}

/* ------------------------------ nav ------------------------------ */

function NavLink({ item, step }: { item: HeroNavItem; step: number }) {
  return (
    <li className="eh-anim eh-rise" style={d(0.15 + step * 0.08)}>
      <Link href={item.href} className="eh-nav-link">
        <span className="eh-roll">
          <span>{item.label}</span>
          <span aria-hidden>{item.label}</span>
        </span>
      </Link>
    </li>
  );
}

function InkButton({
  item,
  className,
}: {
  item: HeroNavItem;
  className?: string;
}) {
  return (
    <Link href={item.href} className={`eh-cta ${className ?? ""}`}>
      <span className="eh-cta-label">{item.label}</span>
      <span aria-hidden className="eh-mark">
        <ArrowUpRight className="eh-arrow eh-arrow-out" strokeWidth={2} />
        <ArrowUpRight className="eh-arrow eh-arrow-in" strokeWidth={2} />
      </span>
    </Link>
  );
}

/* ------------------------------ book covers ------------------------------ */

const COVERS: Record<HeroBook["art"], { cover: string; spine: string }> = {
  shield: { cover: "#f8dccb", spine: "#fb923c" },
  blocks: { cover: "#d3e3d2", spine: "#8fb59a" },
  pulse: { cover: "#f3e2b8", spine: "#d9a441" },
  nodes: { cover: "#e2daf0", spine: "#b4a6d8" },
  pipeline: { cover: "#d3e6f1", spine: "#a3c8de" },
};

function CoverArt({ art }: { art: HeroBook["art"] }) {
  const common = {
    viewBox: "0 0 100 139",
    preserveAspectRatio: "xMidYMid slice",
    "aria-hidden": true,
    className: "eh-book-art",
  } as const;
  switch (art) {
    case "shield": // security: a shield over a lock
      return (
        <svg {...common}>
          <rect width="100" height="139" fill="#f8dccb" />
          <path
            d="M50 70l26 9v17c0 17-11 28-26 33-15-5-26-16-26-33V79z"
            fill="#fbe7da"
          />
          <path
            d="M50 80l18 6v11c0 12-8 19-18 23-10-4-18-11-18-23V86z"
            fill="#fb923c"
          />
          <rect x="44" y="96" width="12" height="10" rx="2" fill="#fbe7da" />
          <path
            d="M46 96v-4a4 4 0 0 1 8 0v4"
            fill="none"
            stroke="#fbe7da"
            strokeWidth="2"
          />
        </svg>
      );
    case "blocks": // infrastructure as code: stacked modules
      return (
        <svg {...common}>
          <rect width="100" height="139" fill="#d3e3d2" />
          <rect x="14" y="112" width="72" height="12" rx="1.5" fill="#8fb59a" />
          <rect x="20" y="99" width="28" height="12" rx="1.5" fill="#a9c8b1" />
          <rect x="52" y="99" width="28" height="12" rx="1.5" fill="#f2e9d6" />
          <rect x="34" y="86" width="32" height="12" rx="1.5" fill="#a9c8b1" />
          <rect x="0" y="124" width="100" height="15" fill="#bcd4bd" />
        </svg>
      );
    case "pulse": // reliability: an uptime line with one blip
      return (
        <svg {...common}>
          <rect width="100" height="139" fill="#f3e2b8" />
          {Array.from({ length: 20 }, (_, i) => (
            <rect
              key={i}
              x={10 + (i % 10) * 8.2}
              y={i < 10 ? 92 : 104}
              width="5.6"
              height="8"
              rx="1"
              fill={i === 13 ? "#c2410c" : "#d9c17f"}
            />
          ))}
          <path
            d="M8 124h28l5-9 6 16 6-12 4 5h35"
            fill="none"
            stroke="#b8862b"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "nodes": // AI / platforms: a small graph
      return (
        <svg {...common}>
          <rect width="100" height="139" fill="#e2daf0" />
          <g stroke="#b4a6d8" strokeWidth="2">
            <path d="M24 92l26 14 26-18M50 106l-12 20M50 106l16 18" />
          </g>
          <g fill="#f6f1fb">
            <circle cx="24" cy="92" r="6" />
            <circle cx="76" cy="88" r="6" />
            <circle cx="38" cy="126" r="5" />
            <circle cx="66" cy="124" r="5" />
          </g>
          <circle cx="50" cy="106" r="8" fill="#9b87cf" />
        </svg>
      );
    case "pipeline": // CI/CD: stages joined by a track
      return (
        <svg {...common}>
          <rect width="100" height="139" fill="#d3e6f1" />
          <path d="M12 108h76" stroke="#a3c8de" strokeWidth="3" />
          {[18, 40, 62, 84].map((cx, i) => (
            <circle
              key={cx}
              cx={cx}
              cy="108"
              r="7"
              fill={i === 3 ? "#c2410c" : "#f4f9fc"}
              stroke="#a3c8de"
              strokeWidth="2"
            />
          ))}
          <path
            d="M15 108l2 2 4-4"
            stroke="#7aa9c4"
            strokeWidth="1.6"
            fill="none"
          />
        </svg>
      );
  }
}

/* ------------------------------ book card ------------------------------ */

const TURN = { stiffness: 160, damping: 20, mass: 0.7 };
const OPEN = { stiffness: 90, damping: 17, mass: 0.9 };
const REST = { y: -24, x: 6 };
/** How long each book stays on the shelf before the next slides in (the pips show it filling). */
const AUTO_MS = 4200;
const SLIDE = {
  enter: (way: number) => ({ x: way >= 0 ? "100%" : "-100%" }),
  center: { x: "0%" },
  exit: (way: number) => ({ x: way >= 0 ? "-100%" : "100%" }),
};
/** A horizontal drag this long (px) on the book turns to the next or previous one. */
const SWIPE = 40;

function BookCard({
  books,
  byline,
  onScreen,
}: {
  books: HeroBook[];
  byline: string;
  onScreen: boolean;
}) {
  const reduce = useReducedMotion();
  const fine = useMedia(MEDIA.fine);
  // which book, and which way the shelf last moved (1: the next slides in from the right)
  const [[index, dir], setPage] = useState<[number, number]>([0, 1]);
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const press = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const peek = useMotionValue(0);
  const openness = useMotionValue(0);
  const sx = useSpring(px, TURN);
  const sy = useSpring(py, TURN);
  const sp = useSpring(peek, TURN);
  const so = useSpring(openness, OPEN);
  const rotateY = useTransform(
    [sx, so],
    ([x, o]: number[]) => (REST.y + x * 14) * (1 - o) + x * 3 * o,
  );
  const rotateX = useTransform(
    [sy, so],
    ([y, o]: number[]) => (REST.x - y * 7) * (1 - o) - y * 2 * o,
  );
  const shift = useTransform(so, (v) => `${v * 50}%`);
  const scale = useTransform(so, (v) => 1 + v * 0.18);
  const shadow = useTransform(so, (v) => 1 + v * 1.1);
  const coverRotate = useTransform(
    [sp, so],
    ([p, o]: number[]) => -Math.max(p * 32, o * 178),
  );
  const turning = fine && !reduce;
  const book = books[index];
  const colors = COVERS[book.art];

  // Escape closes an open book.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        openness.set(0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, openness]);

  // The books move on by themselves unless hovered, open, off screen or under reduced motion.
  const running = !hovered && !open && !reduce && onScreen && books.length > 1;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(
      () => setPage(([i]) => [(i + 1) % books.length, 1]),
      AUTO_MS,
    );
    return () => window.clearTimeout(t);
  }, [running, index, books.length]);

  // Clicking the book opens it to the blurb on the first page, and clicking again closes it.
  // Once open, "Read the essay" (and the arrow under the card) follows the link.
  const setBook = (next: boolean) => {
    if (next) peek.set(0);
    setOpen(next);
    openness.set(next ? 1 : 0);
    if (reduce) so.jump(next ? 1 : 0);
  };
  const toggleBook = () => setBook(!open);

  // Another book: the open one shuts first, and the shelf slides the way the reader asked.
  const goTo = (to: number, way: number) => {
    if (to === index) return;
    if (open) setBook(false);
    setPage([(to + books.length) % books.length, way]);
  };
  const step = (way: 1 | -1) => goTo(index + way, way);

  const style = {
    rotateY,
    rotateX,
    x: shift,
    scale,
    "--cover": colors.cover,
    "--spine": colors.spine,
  } as MotionStyle;

  return (
    <figure
      className="eh-book"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="eh-book-panel">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${open ? "Close" : "Open"} the essay “${book.title}”`}
        aria-keyshortcuts={books.length > 1 ? "ArrowLeft ArrowRight" : undefined}
        data-cursor={open ? "Close" : "Open"}
        className="eh-book-frame eh-anim eh-curtain"
        style={d(0.6)}
        onClick={() => {
          // the end of a swipe is not a click on the book
          if (swiped.current) {
            swiped.current = false;
            return;
          }
          toggleBook();
        }}
        onKeyDown={(e) => {
          if (books.length < 2) return;
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            step(e.key === "ArrowRight" ? 1 : -1);
          }
        }}
        onPointerDown={(e) => {
          press.current = { x: e.clientX, y: e.clientY };
          swiped.current = false;
        }}
        onPointerUp={(e) => {
          const p = press.current;
          press.current = null;
          if (!p || books.length < 2) return;
          const dx = e.clientX - p.x;
          if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(e.clientY - p.y)) {
            swiped.current = true;
            step(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => {
          press.current = null;
        }}
        onPointerEnter={() => {
          if (turning && !open) peek.set(1);
        }}
        onPointerMove={(e: ReactPointerEvent<HTMLButtonElement>) => {
          if (!turning) return;
          const r = e.currentTarget.getBoundingClientRect();
          px.set(((e.clientX - r.left) / r.width) * 2 - 1);
          py.set(((e.clientY - r.top) / r.height) * 2 - 1);
        }}
        onPointerLeave={() => {
          px.set(0);
          py.set(0);
          peek.set(0);
        }}
      >
        <span aria-hidden className="eh-book-stage">
          <m.span className="eh-book-shadow" style={{ scaleX: shadow }} />
          <AnimatePresence initial={false} custom={dir}>
            <m.span
              key={index}
              className="eh-book-slot"
              custom={dir}
              variants={SLIDE}
              initial="enter"
              animate="center"
              exit="exit"
              transition={
                reduce
                  ? { duration: 0 }
                  : { duration: 0.9, ease: [0.65, 0, 0.35, 1] }
              }
            >
              <m.span className="eh-book-3d" style={style}>
                <span className="eh-book-back" />
                <span className="eh-book-edge" />
                <span className="eh-book-spine">
                  <span>{book.topic}</span>
                </span>
                <span className="eh-book-page">
                  <span className="eh-book-page-text">{book.text}</span>
                  <span className="eh-book-folio">1</span>
                </span>
                <span className="eh-book-hinge">
                  <m.span
                    className="eh-book-cover"
                    style={{ rotateY: coverRotate }}
                  >
                    <span className="eh-book-front">
                      <CoverArt art={book.art} />
                      <span className="eh-book-title">{book.title}</span>
                      <span className="eh-book-byline">{byline}</span>
                    </span>
                    <span className="eh-book-inside">
                      <span className="eh-book-chapter">{book.date}</span>
                      <span className="eh-book-inside-title">{book.topic}</span>
                    </span>
                  </m.span>
                </span>
              </m.span>
            </m.span>
          </AnimatePresence>
        </span>
      </button>
      {books.length > 1 && (
        <>
          <button
            type="button"
            className="eh-book-nav eh-book-prev"
            aria-label="Previous essay"
            onClick={() => step(-1)}
          >
            <ChevronLeft aria-hidden strokeWidth={2.5} />
          </button>
          <button
            type="button"
            className="eh-book-nav eh-book-next"
            aria-label="Next essay"
            onClick={() => step(1)}
          >
            <ChevronRight aria-hidden strokeWidth={2.5} />
          </button>
          <div role="group" aria-label="Essays" className="eh-book-pips eh-anim eh-fade" style={d(1.1)}>
            {books.map((b, i) => (
              <button
                key={b.href}
                type="button"
                className="eh-book-pip"
                aria-label={`Essay ${i + 1} of ${books.length}: ${b.title}`}
                aria-current={i === index || undefined}
                onClick={() => goTo(i, i > index ? 1 : -1)}
              >
                {/* the shown book's pip fills while the shelf waits to move on */}
                {i === index && (
                  <span
                    key={`${index}-${running}`}
                    className={running ? "is-running" : undefined}
                    style={{ animationDuration: `${AUTO_MS}ms` }}
                  />
                )}
              </button>
            ))}
          </div>
        </>
      )}
      <AnimatePresence>
        {open && (
          <m.span
            key="read"
            className="eh-book-read"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={reduce ? { duration: 0 } : { duration: 0.35, delay: 0.25, ease: EASE }}
          >
            <Link href={book.href}>
              Read the essay
              <ArrowUpRight aria-hidden className="size-4" strokeWidth={2.25} />
            </Link>
          </m.span>
        )}
      </AnimatePresence>
      </div>
      <p className="sr-only" aria-live="polite">
        {open ? `${book.title}. ${book.text}` : ""}
      </p>
      <figcaption className="eh-book-caption eh-anim eh-fade" style={d(1)}>
        <span className="eh-book-label">{book.label}</span>
        <span className="eh-book-topic">{book.topic}</span>
        <Link
          href={book.href}
          aria-label={`Read “${book.title}”`}
          className="eh-book-arrow"
        >
          <span className="eh-mark">
            <ArrowUpRight
              aria-hidden
              className="eh-arrow eh-arrow-out"
              strokeWidth={2}
            />
            <ArrowUpRight
              aria-hidden
              className="eh-arrow eh-arrow-in"
              strokeWidth={2}
            />
          </span>
        </Link>
      </figcaption>
    </figure>
  );
}

/* ------------------------------ the note to the next on-call ------------------------------ */

type Stage = "typing" | "pressing" | "sealing";
const pad2 = (n: number) => String(n).padStart(2, "0");
/** The envelope answers the reader with a spring, once they have touched it. */
const HANDLE = { type: "spring", stiffness: 260, damping: 24, mass: 0.8 } as const;

function Envelope({
  letter,
  message,
  date,
  open,
  lift,
}: {
  letter: HeroLetter;
  message: string;
  date: string;
  /** The seal is broken and the letter is out, to be read. */
  open: boolean;
  /** Under the pointer: the flap lifts and the letter peeks out. */
  lift: boolean;
}) {
  const reduce = useReducedMotion();
  // already seen this visit: show the sealed envelope at once (only timing changes, so the server
  // render and the first client render still match)
  const [seen] = useState(() => typeof document !== "undefined" && document.documentElement.classList.contains("eh-seen"));
  // Once the reader has touched it, every move is theirs: no more entrance delays.
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (open || lift) setLive(true);
  }, [open, lift]);
  const t = (delay: number, duration: number) =>
    reduce || seen ? { duration: 0 } : live || open || lift ? HANDLE : { delay, duration, ease: EASE };
  return (
    <span aria-hidden className={`eh-envelope ${open ? "is-open" : ""}`}>
      <m.span
        className="eh-env-letter"
        initial={{ y: "-78%" }}
        animate={{ y: open ? "-56%" : lift ? "-4%" : "6%" }}
        transition={t(0.2, 1.05)}
      >
        <span className="eh-env-note">
          <span className="eh-env-note-greeting">{letter.greeting}</span>
          {message}
        </span>
      </m.span>
      <span className="eh-env-side eh-env-left" />
      <span className="eh-env-side eh-env-right" />
      <span className="eh-env-bottom" />
      <m.span
        className="eh-env-flap"
        // behind the letter once it is open, so the letter comes out in front of it
        style={{ zIndex: open ? 0 : 3 }}
        initial={{ rotateX: 180, opacity: 0 }}
        animate={{ rotateX: open ? 180 : lift ? 34 : 0, opacity: 1 }}
        transition={t(1.2, 0.95)}
      >
        <span />
      </m.span>
      <m.span
        className="eh-seal"
        initial={{ scale: 2.2, opacity: 0 }}
        animate={open ? { scale: 0.4, opacity: 0, rotate: -40, y: "-40%" } : { scale: lift ? 1.06 : 1, opacity: 1, rotate: 0, y: "0%" }}
        transition={t(2.25, 0.55)}
      >
        {letter.seal}
      </m.span>
      <m.span
        className="eh-postmark"
        initial={{ scale: 1.7, rotate: -34, opacity: 0 }}
        animate={{ scale: 1, rotate: -12, opacity: 1 }}
        transition={t(2.75, 0.55)}
      >
        <span>{letter.postmark}</span>
        <span className="font-mono font-normal tracking-normal">{date}</span>
      </m.span>
    </span>
  );
}

function OnCallNote({
  letter,
  onScreen,
}: {
  letter: HeroLetter;
  onScreen: boolean;
}) {
  // Read after mount: the server cannot know the preference, and the typed text must match it.
  const prefersStill = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduce = mounted && prefersStill;
  const fine = useMedia(MEDIA.fine);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(0);
  const [stage, setStage] = useState<Stage>("typing");
  const [started, setStarted] = useState(false);
  // the reader's hands on it: hovering holds a sealed envelope, opening it holds it until sent
  const [hover, setHover] = useState(false);
  const [opened, setOpened] = useState(false);
  const message = letter.messages[index];
  const shown = reduce ? message : message.slice(0, typed);
  const finished = shown.length === message.length;
  const date = (() => {
    const t = new Date();
    t.setDate(t.getDate() + 1);
    return t.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  })();

  // Typing starts once the hero's entrance has played.
  useEffect(() => {
    const cls = document.documentElement.classList;
    const ms = cls.contains("eh-seen") ? 300 : cls.contains("eh-splash-on") ? 1900 : 1300;
    const t = window.setTimeout(() => setStarted(true), ms);
    return () => window.clearTimeout(t);
  }, []);

  const nextNote = useCallback(() => {
    setOpened(false);
    setIndex((i) => (i + 1) % letter.messages.length);
    setTyped(0);
    setStage("typing");
  }, [letter.messages.length]);

  const held = stage === "sealing" && (hover || opened);
  useEffect(() => {
    if (!started || reduce || !onScreen || held) return;
    let delay: number;
    let step: () => void;
    if (stage === "typing" && typed < message.length) {
      delay = 0.055 + (/[,.]/.test(message[typed - 1] ?? "") ? 0.32 : 0);
      step = () => setTyped((n) => n + 1);
    } else if (stage === "typing") {
      delay = 1.3;
      step = () => setStage("pressing");
    } else if (stage === "pressing") {
      delay = 0.8;
      step = () => setStage("sealing");
    } else {
      delay = 4.4;
      step = nextNote;
    }
    const t = window.setTimeout(step, delay * 1000);
    return () => window.clearTimeout(t);
  }, [started, reduce, onScreen, held, stage, typed, message, nextNote]);

  // One click moves the note on a step: finish and stamp it, seal it, break the seal, send it.
  const act = () => {
    setStarted(true);
    if (stage === "typing") {
      setTyped(message.length);
      setStage(reduce ? "sealing" : "pressing");
    } else if (stage === "pressing") {
      setStage("sealing");
    } else if (!opened) {
      setOpened(true);
    } else {
      nextNote();
    }
  };
  const n = `${pad2(index + 1)} / ${pad2(letter.messages.length)}`;
  const label =
    stage === "typing"
      ? `Finish and stamp note ${n}`
      : stage === "pressing"
        ? "Seal the note"
        : opened
          ? "Send it, and write the next note"
          : "Break the seal and read the note";
  const verb = fine ? "Click" : "Tap";
  // what the cursor tag says over the note: the next step, in a word
  const cue = stage === "typing" ? "Stamp" : stage === "pressing" ? "Seal" : opened ? "Send" : "Open";

  const swap = reduce ? { duration: 0 } : { duration: 0.75, ease: EASE };
  return (
    <section
      aria-label={letter.eyebrow}
      className="eh-pad eh-anim eh-fade"
      style={d(0.7)}
    >
      <div className="sr-only">
        <p>{letter.greeting}</p>
        <ul>
          {letter.messages.map((msg) => (
            <li key={msg}>{msg}</li>
          ))}
        </ul>
      </div>
      <div className="eh-pad-inner">
        <AnimatePresence mode="wait" initial={false}>
          {stage !== "sealing" ? (
            <m.div
              key={`sheet-${index}`}
              aria-hidden
              className="eh-letter-sheet"
              initial={{ opacity: 0, y: 28, rotate: -1.2 }}
              animate={{ opacity: 1, y: 0, rotate: -1.2 }}
              exit={{ opacity: 0, y: 40, scale: 0.94, rotate: -1.2 }}
              transition={swap}
            >
              <p className="eh-letter-eyebrow">{letter.eyebrow}</p>
              <span
                className={`eh-letter-stamp ${finished ? "is-ready" : ""} ${stage === "pressing" ? "is-pressed" : ""}`}
              >
                {letter.stamp}
              </span>
              <p className="eh-letter-greeting">{letter.greeting}</p>
              <p className="eh-letter-field">
                {shown}
                {stage === "typing" && !reduce && <span className="eh-caret" />}
              </p>
              <p className="eh-letter-meta">
                <span>
                  {letter.counter} {n}
                </span>
                <span className="eh-letter-hint">
                  {stage === "typing" ? `${verb} to stamp it` : "Stamped"}
                </span>
              </p>
            </m.div>
          ) : (
            <m.div
              key={`env-${index}`}
              aria-hidden
              className="eh-letter-envelope-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: "70%", rotate: 8 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { duration: 0.9, ease: [0.6, 0, 0.35, 1] }
              }
            >
              <p className="eh-letter-eyebrow">
                {letter.sealing} · {date}
              </p>
              <Envelope
                letter={letter}
                message={message}
                date={date}
                open={opened}
                lift={hover && !opened}
              />
              <p className="eh-env-hint">
                {opened ? `${verb} to send it on →` : `${verb} to break the seal`}
              </p>
            </m.div>
          )}
        </AnimatePresence>
        <button
          type="button"
          className="eh-pad-hit"
          data-cursor={cue}
          aria-label={label}
          onClick={act}
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
        />
      </div>
    </section>
  );
}

/* ------------------------------ figure (name + portrait) ------------------------------ */

type Drift = {
  firstX: MotionStyle["x"];
  firstY: MotionStyle["y"];
  lastX: MotionStyle["x"];
  lastY: MotionStyle["y"];
  portraitX: MotionStyle["x"];
};

function Figure({
  props,
  drift,
  ink = false,
}: {
  props: EditorialHeroProps;
  drift: Drift;
  ink?: boolean;
}) {
  const { name, portrait } = props;
  const Name = ink ? "div" : "h1";
  return (
    <div
      className={ink ? "eh-figure-ink" : "eh-figure"}
      aria-hidden={ink || undefined}
    >
      <Name className="eh-name">
        {!ink && (
          <span className="sr-only">{`${name.first} ${name.last}, ${props.roles.join(", ")} engineer`}</span>
        )}
        <m.span
          className="eh-first"
          style={{ x: drift.firstX, y: drift.firstY }}
        >
          {ink ? name.first : <MaskedWord text={name.first} delay={0.1} />}
        </m.span>
        <m.span className="eh-last" style={{ x: drift.lastX, y: drift.lastY }}>
          {ink ? (
            name.last
          ) : (
            <MaskedWord text={name.last} delay={0.25} reverse above />
          )}
        </m.span>
      </Name>
      {/* eslint-disable-next-line @next/next/no-img-element -- sized by the layout; served from img-opt */}
      <m.img
        src={optimizedImageUrl(portrait.src, 828)}
        srcSet={PORTRAIT_WIDTHS.map((w) => `${optimizedImageUrl(portrait.src, w)} ${Math.min(w, portrait.width)}w`).join(", ")}
        sizes="(min-width: 1024px) 38vw, 75vw"
        alt={ink ? "" : portrait.alt}
        width={portrait.width}
        height={portrait.height}
        decoding={ink ? "async" : "sync"}
        fetchPriority={ink ? undefined : "high"}
        draggable={false}
        className={ink ? "eh-portrait" : "eh-portrait eh-anim eh-portrait-in"}
        // starts early: the portrait is the largest paint, so its wait is the page's LCP
        style={{ x: drift.portraitX, ...(ink ? {} : d(0.15)) }}
      />
    </div>
  );
}

/** The resized WebP copies in public/img-opt (the 2 MB PNG cut-out is only their source). */
const PORTRAIT_WIDTHS = [384, 640, 828, 1200] as const;

/* ------------------------------ root ------------------------------ */

const DEPTH = { stiffness: 50, damping: 18, mass: 0.9 };
const SPOT = { stiffness: 380, damping: 36, mass: 0.6 };

export default function EditorialHero(props: EditorialHeroProps) {
  // Leaving the home page (a client-side navigation keeps the document) marks the entrance as seen,
  // so coming back shows the finished hero instead of playing it again.
  useEffect(() => () => document.documentElement.classList.add("eh-seen"), []);
  const {
    name,
    roles,
    headline,
    description,
    status,
    nav,
    actions,
    books,
    letter,
    socials,
    githubTotal,
  } = props;
  const reduceMotion = useReducedMotion();
  const fine = useMedia(MEDIA.fine);
  const wide = useMedia(MEDIA.wide);
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const [spotReady, setSpotReady] = useState(false);
  const spotOpen = useRef(false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const dx = useSpring(pointerX, DEPTH);
  const dy = useSpring(pointerY, DEPTH);
  const drift: Drift = {
    firstX: useTransform(dx, (v) => v * -6),
    firstY: useTransform(dy, (v) => v * -2.4),
    lastX: useTransform(dx, (v) => v * -9),
    lastY: useTransform(dy, (v) => v * -2.7),
    portraitX: useTransform(dx, (v) => v * 14),
  };
  const spotX = useMotionValue(0);
  const spotY = useMotionValue(0);
  const spotR = useMotionValue(0);
  const cx = useSpring(spotX, SPOT);
  const cy = useSpring(spotY, SPOT);
  const spotStyle = {
    "--spot-x": useMotionTemplate`${cx}px`,
    "--spot-y": useMotionTemplate`${cy}px`,
    "--spot-r": useMotionTemplate`${spotR}px`,
    "--spot-o": useTransform(spotR, (r) => Math.min(1, r / 60)),
  } as MotionStyle;

  const depthOn = fine && !reduceMotion;
  const spotOn = depthOn && wide && spotReady;
  const cursorOn = fine && !reduceMotion;

  useEffect(() => {
    const t = window.setTimeout(() => setSpotReady(true), 2400);
    return () => window.clearTimeout(t);
  }, []);

  // On wide screens the intro has a fixed box between the name and the bottom edge. Drop its
  // optional parts, least important first, until it fits; on other layouts show everything.
  useEffect(() => {
    const intro = introRef.current;
    const canvas = canvasRef.current;
    if (!intro || !canvas) return;
    const fit = () => {
      if (!wide) {
        delete intro.dataset.trim;
        return;
      }
      for (let level = 0; level <= 3; level++) {
        intro.dataset.trim = String(level);
        // Layout offsets, not scrollHeight: the entrance animation's transforms would count there.
        let bottom = 0;
        for (const child of Array.from(intro.children) as HTMLElement[]) {
          if (child.offsetParent === intro) bottom = Math.max(bottom, child.offsetTop + child.offsetHeight);
        }
        if (bottom <= intro.clientHeight + 1) break;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [wide]);

  // Self-running loops (books, note) hold while the hero is off screen or the tab is hidden.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let visible = true;
    const update = () => setOnScreen(visible && !document.hidden);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (!depthOn) return;
    pointerX.set((e.clientX / window.innerWidth) * 2 - 1);
    pointerY.set((e.clientY / window.innerHeight) * 2 - 1);
    if (!spotOn || !canvasRef.current) return;
    // The lens is for the name and the portrait: over the essays, the note or the intro it closes.
    if (e.target instanceof Element && e.target.closest(".eh-book, .eh-pad, .eh-intro, .eh-vol")) {
      if (spotOpen.current) {
        spotOpen.current = false;
        animate(spotR, 0, { duration: 0.3, ease: EASE });
      }
      return;
    }
    const r = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (!spotOpen.current) {
      spotOpen.current = true;
      if (spotR.get() < 1) {
        cx.jump(x);
        cy.jump(y);
      }
      animate(spotR, 150, { duration: 0.6, ease: EASE });
    }
    spotX.set(x);
    spotY.set(y);
  };
  const onLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
    spotOpen.current = false;
    animate(spotR, 0, { duration: 0.45, ease: EASE });
  };

  return (
    <LazyMotion features={domAnimation}>
      <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
      <section
        ref={sectionRef}
        id="top"
        aria-label={`${name.first} ${name.last}`}
        className={`eh-hero ${cursorOn ? "eh-has-cursor" : ""} ${spotOn ? "eh-spot-on" : ""}`}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        <InkFilters />
        {cursorOn && <InkCursor />}
        <Splash name={name} roles={roles} />

        <header className="eh-wrap relative z-20 max-md:hidden">
          <nav aria-label="Home" className="eh-nav">
            <RecruiterSwitch side="left" className="eh-nav-switch lg:!hidden" />
            <p className="eh-nav-status eh-anim eh-fade" style={d(0.5)}>
              <span aria-hidden className="eh-dot" />
              {status.label}
              <span aria-hidden className="text-accent">
                ·
              </span>
              <span className="text-ink">{status.detail}</span>
            </p>
            <ul className="eh-nav-left">
              {nav.left.map((item, i) => (
                <NavLink
                  key={item.href}
                  item={item}
                  step={nav.left.length - 1 - i}
                />
              ))}
            </ul>
            <Link
              href="/"
              className="eh-logo"
              aria-label={`${name.first} ${name.last}, home`}
            >
              <span className="eh-mask">
                <span style={d(0)}>SB</span>
              </span>
            </Link>
            <ul className="eh-nav-right">
              {nav.right.map((item, i) => (
                <NavLink key={item.href} item={item} step={i} />
              ))}
            </ul>
            <div className="eh-nav-end eh-anim eh-rise" style={d(0.4)}>
              <SearchButton />
              <TerminalToggle />
              <RecruiterSwitch className="max-lg:hidden" />
              <ThemeToggle />
              <InkButton item={nav.cta} />
            </div>
          </nav>
        </header>

        <div className="eh-wrap eh-stage">
          <m.div ref={canvasRef} className="eh-canvas" style={spotStyle}>
            <Figure props={props} drift={drift} />
            {spotOn && <Figure props={props} drift={drift} ink />}

            {/* the volume cover's furniture: the volume number and the blurb */}
            <p aria-hidden className="eh-vol eh-anim eh-fade" style={d(0.7)}>
              <span className="eh-vol-no">
                Vol.<b>I–X</b>
              </span>
              <span className="eh-vol-blurb">Platform engineering, in ten volumes.</span>
            </p>
            <div ref={introRef} className="eh-intro">
              <p className="eh-roles eh-anim eh-write" style={d(0.8)}>
                {roles.map((r, i) => (
                  <Fragment key={r}>
                    {i > 0 && (
                      <span aria-hidden className="text-accent">
                        /
                      </span>
                    )}
                    <span>{r}</span>
                  </Fragment>
                ))}
              </p>
              <p className="eh-headline">
                {headline.map((line, i) => (
                  <span
                    key={line}
                    className="eh-anim eh-write block"
                    style={d(0.9 + i * 0.09)}
                  >
                    {line}
                  </span>
                ))}
              </p>
              <hr className="eh-rule eh-anim eh-draw" style={d(1.25)} />
              <p className="eh-desc eh-anim eh-rise" style={d(1.35)}>
                {description}
              </p>
              <div className="eh-actions eh-anim eh-rise" style={d(1.45)}>
                <Link href={actions.primary.href} className="btn-primary">
                  {actions.primary.label}
                </Link>
                <a href={actions.secondary.href} className="btn-ghost">
                  {actions.secondary.label}
                </a>
              </div>
              <RecruiterNote className="eh-anim eh-rise mt-4 lg:hidden" />
              <ul aria-label="Elsewhere" className="eh-socials">
                {socials.map((s, i) => (
                  <Fragment key={s.href}>
                    {i > 0 && (
                      <li
                        aria-hidden
                        className="eh-anim eh-fade text-accent"
                        style={d(1.5 + i * 0.07)}
                      >
                        /
                      </li>
                    )}
                    <li className="eh-anim eh-rise" style={d(1.5 + i * 0.07)}>
                      <SocialPeek platform={s.label as Platform} githubTotal={githubTotal}>
                        <a
                          href={s.href}
                          {...(s.href.startsWith("http")
                            ? { target: "_blank", rel: "noopener noreferrer" }
                            : {})}
                          className="link-underline"
                        >
                          {s.label}
                        </a>
                      </SocialPeek>
                    </li>
                  </Fragment>
                ))}
              </ul>
            </div>

            {books.length > 0 && (
              <BookCard
                books={books}
                byline={`${name.first} ${name.last}`}
                onScreen={onScreen}
              />
            )}
            {letter.messages.length > 0 && (
              <OnCallNote letter={letter} onScreen={onScreen} />
            )}
          </m.div>
        </div>
      </section>
    </LazyMotion>
  );
}
