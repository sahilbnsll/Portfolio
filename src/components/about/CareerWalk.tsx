"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import careerData from "@/data/career.json";
import { cn } from "@/lib/utils";
import "./career-walk.css";

/**
 * The road so far: a side-scrolling ink landscape. The page's own scroll walks a small figure from
 * Rajasthan to Gurugram, past a signpost for each platform team; a jump (click, tap or the button)
 * collects the results hanging between them. Roles and dates come from career.json, and every result
 * is a line of the résumé.
 *
 * The markup is an ordinary ordered list of stops with their results. career-walk.css turns it into
 * the pinned landscape only when scripts run and motion is welcome; otherwise the list is the page.
 * One requestAnimationFrame loop writes transforms, and only while something is moving.
 */

type Win = { figure: string; text: string; at: number };
type Stop = {
  place: string;
  line: string;
  wins: Win[];
  art: React.ReactNode;
  employer?: string;
  year: string;
};

/** Line art, drawn on the ground line (y = 200) of a 440 × 200 box. */
const FORT = (
  <>
    <path d="M20 200V120h22v-14h14v14h20v-14h14v14h20v-14h14v14h20v80z" />
    <path d="M296 200V96h100v104z" />
    <path d="M150 200V84h146v116z" />
    <path d="M196 200v-52q27-34 54 0v52" />
    <path d="M168 84q0-34 26-40 26 6 26 40zM228 84q0-34 26-40 26 6 26 40zM318 96q0-32 28-40 28 8 28 40z" />
    <path d="M194 44V26M254 44V26M346 56V36M150 100h146M20 140h124M310 120h14v22h-14zM366 120h14v22h-14z" />
  </>
);
const GATE = (
  <>
    <path d="M70 200V92h300v108z" />
    <path d="M52 92 220 28l168 64z" />
    <path d="M96 200V104h22v96zM154 200V104h22v96zM264 200V104h22v96zM322 200V104h22v96z" />
    <path d="M220 48c10 7 18 8 24 8 0 16-7 24-24 31-17-7-24-15-24-31 6 0 14-1 24-8z" />
    <path d="M40 200v-10h360v10z" />
  </>
);
const OFFICE = (
  <>
    <path d="M60 200V84h96v116zM284 200V104h104v96z" />
    <path d="M150 200V24h140v176z" />
    <path d="M168 46h22v16h-22zM209 46h22v16h-22zM250 46h22v16h-22zM168 80h22v16h-22zM209 80h22v16h-22zM250 80h22v16h-22zM168 114h22v16h-22zM209 114h22v16h-22zM250 114h22v16h-22zM204 200v-42h32v42" />
    <path d="M60 110h90M60 136h90M60 162h90M290 128h98M290 152h98M290 176h98M220 24V4" />
  </>
);
const ALPS = (
  <>
    <path d="M-20 200 80 70l44 52 84-112 96 124 40-46 116 112z" />
    <path d="m80 70-26 34 18-6 10 14 14-16 14 12zM208 10l-38 50 22-8 14 20 18-22 24 14z" />
    <path d="M250 200v-34h64v34zM240 168l42-28 42 28zM274 200v-20h16v20" />
    <path d="m366 200 14-40 14 40zM398 200l12-34 12 34z" />
  </>
);
const CITY = (
  <>
    <path d="M24 200V104h64v96zM88 200V56h58v144zM352 200V92h66v108z" />
    <path d="M160 200V20l70-14v194zM230 200V44h56v156zM286 200V76h52v124z" />
    <path d="M174 40h42M174 60h42M174 80h42M174 100h42M174 120h42M174 140h42M174 160h42M102 76h30M102 98h30M102 120h30M102 142h30M102 164h30M246 64h24M246 84h24M246 104h24M246 124h24M246 144h24M246 164h24M300 98h24M300 120h24M300 142h24M38 124h36M38 146h36M38 168h36M366 114h38M366 138h38M366 162h38" />
  </>
);

const STOPS: Stop[] = [
  {
    place: "Rajasthan",
    year: "Start",
    line: "Home, and where the road starts.",
    art: FORT,
    wins: [
      {
        figure: "CI/CD",
        text: "First CI/CD workflows, as an intern at Xebia in 2022",
        at: 0.5,
      },
    ],
  },
  {
    place: "Qapita",
    employer: "Qapita Fintech",
    year: "2023",
    line: "Security gates in the pipelines, before anything ships.",
    art: GATE,
    wins: [
      {
        figure: "95%",
        text: "of critical vulnerabilities stopped before release at Qapita",
        at: 0.5,
      },
    ],
  },
  {
    place: "Capgemini",
    employer: "Capgemini",
    year: "2024",
    line: "One monolithic pipeline, split into stages that can fail alone.",
    art: OFFICE,
    wins: [
      {
        figure: "20%",
        text: "faster incident response at Capgemini, with alerts routed to Slack",
        at: 0.5,
      },
    ],
  },
  {
    place: "Buyogo",
    employer: "Buyogo AG",
    year: "2024",
    line: "Two years owning the infrastructure of a Swiss SaaS company.",
    art: ALPS,
    wins: [
      {
        figure: "40%",
        text: "off the AWS bill at Buyogo, more than $40K a year",
        at: 0.37,
      },
      {
        figure: "15→6",
        text: "minute deployments at Buyogo, across 20+ repositories",
        at: 0.5,
      },
      {
        figure: "99.99%",
        text: "availability for 500+ merchants at Buyogo",
        at: 0.63,
      },
    ],
  },
  {
    place: "BNY Finserv",
    employer: "BNY Finserv Pvt. Ltd.",
    year: "2026",
    line: "Gurugram. A multi-account AWS foundation for BNYPay, from the first commit.",
    art: CITY,
    wins: [],
  },
];
const LAST = STOPS.length - 1;
const WINS = STOPS.flatMap((s) => s.wins);

/** Role and dates as the résumé has them. */
const job = (employer?: string) => {
  const p = careerData.career.find((c) => c.name === employer)?.positions[0] as
    | { title: string; start: string; end?: string }
    | undefined;
  return p && { title: p.title, dates: `${p.start} – ${p.end ?? "now"}` };
};

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
/** Scroll progress → position in stops. The figure rests at each signpost while its board is read. */
const paced = (p: number) => {
  const x = clamp(p) * LAST;
  const i = Math.min(LAST - 1, Math.floor(x));
  const t = clamp((x - i - 0.14) / 0.72);
  return i + t * t * (3 - 2 * t);
};

const JUMP_MS = 640;
const JUMP_PX = 78;

export default function CareerWalk() {
  const section = useRef<HTMLElement>(null);
  const world = useRef<HTMLOListElement>(null);
  const hills = useRef<SVGSVGElement>(null);
  const sun = useRef<HTMLSpanElement>(null);
  const walker = useRef<HTMLSpanElement>(null);
  const figure = useRef<SVGSVGElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const jumpFn = useRef<() => void>(() => {});
  const [stop, setStop] = useState(0);
  const [got, setGot] = useState<ReadonlySet<string>>(new Set());
  const [last, setLast] = useState<Win | null>(null);

  useEffect(() => {
    const el = section.current;
    const fig = figure.current;
    if (!el || !fig || !world.current || !walker.current) return;
    const live = matchMedia(
      "(prefers-reduced-motion: no-preference) and (min-height: 560px)",
    );
    const limb = (name: string) =>
      fig.querySelector<SVGGElement>(`[data-limb=${name}]`)!;
    const [legA, shinA, legB, shinB, armA, armB] = [
      "leg-a",
      "shin-a",
      "leg-b",
      "shin-b",
      "arm-a",
      "arm-b",
    ].map(limb);
    const coins = [
      ...world.current.querySelectorAll<HTMLElement>("[data-win]"),
    ];
    const taken = new Set<string>();

    let raf = 0;
    let pos = -1;
    let walked = 0;
    let stride = 0; // 0 standing, 1 walking
    let facing = 1;
    let jumpAt = 0;
    let shown = -1;
    let spacing = 0;
    let reach: { el: HTMLElement; x: number }[] = [];

    const measure = () => {
      const stops = world.current!.children;
      spacing =
        (stops[1] as HTMLElement).offsetLeft -
        (stops[0] as HTMLElement).offsetLeft;
      const at = walker.current!.offsetLeft;
      // world distance at which each result is right above the figure
      reach = coins.map((c) => ({
        el: c,
        x:
          (c.closest("[data-stop]") as HTMLElement).offsetLeft +
          c.offsetLeft +
          c.offsetWidth / 2 -
          at,
      }));
    };
    const target = () => {
      const r = el.getBoundingClientRect();
      return paced(-r.top / Math.max(1, r.height - window.innerHeight));
    };

    const frame = (now: number) => {
      raf = 0;
      const to = target();
      const from = pos < 0 ? to : pos;
      pos = Math.abs(to - from) < 0.0004 ? to : from + (to - from) * 0.16;
      const x = pos * spacing;
      const moved = (pos - from) * spacing;
      if (Math.abs(moved) > 0.3) facing = moved > 0 ? 1 : -1;
      walked += Math.abs(moved);
      stride += (Math.min(1, Math.abs(moved) / 1.6) - stride) * 0.2;

      const t = jumpAt ? (now - jumpAt) / JUMP_MS : 1;
      const air = t < 1 ? 4 * t * (1 - t) : 0;
      if (t >= 1) jumpAt = 0;

      world.current!.style.transform = `translate3d(${-x}px,0,0)`;
      hills.current!.style.transform = `translate3d(${-x * 0.28}px,0,0)`;
      sun.current!.style.transform = `translate3d(${-x * 0.06}px,${Math.sin((pos / LAST) * Math.PI) * -48}px,0)`;
      bar.current!.style.transform = `scaleX(${pos / LAST})`;

      const a = walked / 10;
      const swing = Math.sin(a) * 27 * stride;
      const turn = (g: SVGGElement, deg: number) =>
        g.setAttribute("transform", `rotate(${deg.toFixed(1)})`);
      turn(legA, air ? -34 * air : -swing);
      turn(shinA, air ? 58 * air : Math.max(0, Math.cos(a)) * 42 * stride);
      turn(legB, air ? 22 * air : swing);
      turn(shinB, air ? 46 * air : Math.max(0, -Math.cos(a)) * 42 * stride);
      turn(armA, air ? -120 * air : swing * 0.9);
      turn(armB, air ? 60 * air : -swing * 0.9);
      const bob = Math.abs(Math.cos(a)) * 2 * stride;
      walker.current!.style.transform = `translate3d(0,${-(air * JUMP_PX + bob)}px,0) scaleX(${facing})`;

      if (air > 0.4)
        for (const c of reach) {
          const id = c.el.dataset.win!;
          if (Math.abs(c.x - x) > 48 || taken.has(id)) continue;
          taken.add(id);
          setGot(new Set(taken));
          setLast(WINS.find((w) => w.figure === id) ?? null);
        }

      const near = Math.round(pos);
      if (near !== shown) setStop((shown = near));
      if (pos !== to || jumpAt || stride > 0.02) wake();
    };
    const wake = () => {
      if (!raf && live.matches) raf = requestAnimationFrame(frame);
    };

    jumpFn.current = () => {
      if (!live.matches || jumpAt) return;
      jumpAt = performance.now();
      wake();
    };

    let visible = false;
    const onScroll = () => visible && wake();
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      onScroll();
    });
    const ro = new ResizeObserver(() => {
      measure();
      wake();
    });
    io.observe(el);
    ro.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const jump = useCallback(() => jumpFn.current(), []);
  const walkTo = (i: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top + (i / LAST) * (el.offsetHeight - window.innerHeight),
      behavior: "smooth",
    });
  };

  return (
    <section
      ref={section}
      id="road"
      aria-labelledby="road-title"
      className="cw"
    >
      {/* the button below does the same for the keyboard */}
      <div
        className="cw-stage"
        onPointerDown={(e) =>
          !(e.target as Element).closest("button, a") && jump()
        }
      >
        <div className="container-page cw-head">
          <div>
            <p className="comic-caption mb-4">The road so far</p>
            <h2
              id="road-title"
              className="display text-[clamp(1.8rem,4.2vw,3.25rem)]"
            >
              Four platform teams,{" "}
              <span className="italic text-accent">on foot.</span>
            </h2>
          </div>
          <div className="cw-hud">
            <div className="cw-track">
              <span aria-hidden className="cw-rail">
                <span ref={bar} />
              </span>
              {STOPS.map((s, i) => (
                <button
                  key={s.place}
                  type="button"
                  onClick={() => walkTo(i)}
                  aria-label={`Walk to ${s.place}`}
                  aria-current={i === stop ? "step" : undefined}
                  className={cn("cw-tick", i <= stop && "is-past")}
                >
                  <span aria-hidden />
                </button>
              ))}
            </div>
            <p className="cw-score">
              <span aria-hidden className="cw-coin-dot" /> {got.size}/
              {WINS.length}
              <span className="sr-only"> results collected</span>
            </p>
            <button type="button" onClick={jump} className="chip cw-jump">
              Jump <ArrowUp className="size-3.5" aria-hidden />
            </button>
          </div>
          <p aria-live="polite" className="cw-say">
            {last ? (
              <span key={last.figure} className="move-in inline-block">
                <strong>{last.figure}</strong> {last.text}
              </span>
            ) : (
              "Scroll to walk. Click or tap to jump for the results."
            )}
          </p>
        </div>

        <span ref={sun} aria-hidden className="cw-sun" />
        <svg
          ref={hills}
          aria-hidden
          className="cw-hills"
          width="4200"
          height="240"
          viewBox="0 0 4200 240"
        >
          <defs>
            <pattern
              id="cw-dots"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="3.5" cy="3.5" r="1.3" fill="currentColor" />
            </pattern>
          </defs>
          <path className="cw-hill" d={HILLS} />
        </svg>

        <ol ref={world} className="cw-world">
          {STOPS.map((s, i) => {
            const role = job(s.employer);
            return (
              <li
                key={s.place}
                data-stop
                className="cw-stop"
                style={{ "--i": i } as React.CSSProperties}
              >
                <svg aria-hidden className="cw-art" viewBox="-20 0 480 204">
                  {s.art}
                </svg>
                <div className={cn("cw-board", i === stop && "is-near")}>
                  <span className="narration cw-year">{s.year}</span>
                  <h3 className="display text-2xl">{s.place}</h3>
                  {role && (
                    <p className="mt-1 font-mono text-[0.72rem] text-ink-2">
                      {role.title}
                      <br />
                      {role.dates}
                    </p>
                  )}
                  <p className="mt-2 text-sm leading-snug text-ink-2">
                    {s.line}
                  </p>
                </div>
                {s.wins.length > 0 && (
                  <ul
                    aria-label={`Results after ${s.place}`}
                    className="cw-wins"
                  >
                    {s.wins.map((w) => (
                      <li
                        key={w.figure}
                        data-win={w.figure}
                        className={cn("cw-win", got.has(w.figure) && "is-got")}
                        style={{ "--at": w.at } as React.CSSProperties}
                      >
                        <strong>{w.figure}</strong> <span>{w.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>

        <span aria-hidden className="cw-ground" />
        <a href="#principles" className="cw-skip">
          Skip the walk ↓
        </a>
        <span ref={walker} aria-hidden className="cw-walker">
          <svg ref={figure} viewBox="0 0 64 96" width="64" height="96">
            <g transform="translate(31 56)">
              <g data-limb="arm-b">
                <path
                  className="cw-limb"
                  d="M0-22 -2-4"
                  transform="translate(0 0)"
                />
              </g>
            </g>
            <g transform="translate(31 58)">
              <g data-limb="leg-b">
                <path className="cw-limb cw-far" d="M0 0v18" />
                <g transform="translate(0 18)">
                  <g data-limb="shin-b">
                    <path className="cw-limb cw-far" d="M0 0v16h6" />
                  </g>
                </g>
              </g>
              <g data-limb="leg-a">
                <path className="cw-limb" d="M0 0v18" />
                <g transform="translate(0 18)">
                  <g data-limb="shin-a">
                    <path className="cw-limb" d="M0 0v16h7" />
                  </g>
                </g>
              </g>
            </g>
            {/* coat, scarf, head and hair */}
            <path className="cw-coat" d="M24 33h14l5 31-9-2-3 3-3-3-10 2z" />
            <path
              className="cw-scarf"
              d="M23 29h17v6H23zM24 31 8 34l4 3-6 4 18-4z"
            />
            <path
              className="cw-face"
              d="M24 14q0-6 8-6t9 7l3 5-3 1v4q-1 4-8 4-9 0-9-8z"
            />
            <path
              className="cw-hair"
              d="M22 21q-5-11 2-16 5-5 13-3 8-1 8 6l-5 4q-7 0-11-1l-2 5-2 1z"
            />
            <path className="cw-hair" d="M34 25q5 1 7-1v3q-2 3-7 3-6 0-8-4z" />
            <g transform="translate(31 37)">
              <g data-limb="arm-a">
                <path className="cw-limb cw-sleeve" d="M0 0v10l5 8" />
              </g>
            </g>
          </svg>
        </span>
      </div>
    </section>
  );
}

/** A ridge line that never repeats within the landscape, the same on the server and in the browser. */
const HILLS = (() => {
  let d = "M0 240";
  for (let x = 0; x <= 4200; x += 60) {
    const y =
      120 -
      48 * Math.sin(x / 310) -
      26 * Math.sin(x / 127 + 1) -
      12 * Math.sin(x / 61 + 2);
    d += `L${x} ${Math.round(y)}`;
  }
  return `${d}L4200 240Z`;
})();
