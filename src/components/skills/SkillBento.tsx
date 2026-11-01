"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Workflow } from "lucide-react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  CAT_COLOR,
  LUCIDE_ICONS,
  SKILL_LINKS,
  SKILL_NODES,
  iconUrlOf,
  labelOf,
  nodeById,
  projectsFor,
  type ProjectRef,
  type SkillNode,
} from "@/lib/skill-graph";


/**
 * The skill map at a glance: a bento of three live diagrams, all drawn from the same data as the
 * Explore and Graph views (src/data/skill-graph.json):
 *  - the five outcome areas flowing through DevOps into the case studies they produced, one
 *    sheet printing after another;
 *  - the core toolchain wired into the hub, lighting up one tool at a time;
 *  - the most connected skills, ranked by their links on the map, to scrub through.
 * Anything you select opens it in Explore. Adapted from the "ink orbit" features bento
 * (21st.dev) to the site's tokens, type and motion. Motion only runs while the card is on screen,
 * and none of it runs under prefers-reduced-motion.
 */

type Props = { onExplore: (id: string) => void };

const OUTCOMES = SKILL_NODES.filter((n) => n.cat === "outcome");
const TOOLCHAIN = ["Terraform", "Kubernetes", "GitHub Actions", "Prometheus"]
  .map((id) => nodeById(id))
  .filter((n): n is SkillNode => !!n);

// Case studies in map order: the outcome areas' own first, then any other node's.
const CASES: ProjectRef[] = (() => {
  const seen = new Map<string, ProjectRef>();
  for (const n of [...OUTCOMES, ...SKILL_NODES]) for (const p of projectsFor(n)) if (!seen.has(p.slug)) seen.set(p.slug, p);
  return [...seen.values()];
})();

// Links per skill on the map, most connected first (the hub and outcome areas left out: they are
// the destinations, not the skills).
const RANKED = (() => {
  const deg = new Map<string, number>();
  for (const l of SKILL_LINKS) {
    deg.set(l.source, (deg.get(l.source) ?? 0) + 1);
    deg.set(l.target, (deg.get(l.target) ?? 0) + 1);
  }
  return SKILL_NODES.filter((n) => n.cat !== "hub" && n.cat !== "outcome")
    .map((n) => ({ node: n, links: deg.get(n.id) ?? 0 }))
    .sort((a, b) => b.links - a.links || a.node.id.localeCompare(b.node.id))
    .slice(0, 10);
})();

/** True while the element is on screen (not just the first time), so loops pause off screen. */
function useOnScreen<T extends Element>(threshold = 0.15) {
  const ref = React.useRef<T>(null);
  const [on, setOn] = React.useState(false);
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver !== "function") {
      setOn(true);
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      setOn(e.isIntersecting);
      if (e.isIntersecting) setSeen(true);
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, on, seen] as const;
}

/** Calls `fn` every `ms` while `run` is true. */
function useTicker(run: boolean, ms: number, fn: () => void) {
  const cb = React.useRef(fn);
  cb.current = fn;
  React.useEffect(() => {
    if (!run) return;
    const t = window.setInterval(() => cb.current(), ms);
    return () => window.clearInterval(t);
  }, [run, ms]);
}

/** Keyboard activation for SVG groups acting as buttons. */
const onKey = (fn: () => void) => (e: React.KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fn();
  }
};

function Brackets() {
  return (
    <>
      <span className="sb-c sb-c-tl" aria-hidden="true" />
      <span className="sb-c sb-c-tr" aria-hidden="true" />
      <span className="sb-c sb-c-bl" aria-hidden="true" />
      <span className="sb-c sb-c-br" aria-hidden="true" />
    </>
  );
}

export default function SkillBento({ onExplore }: Props) {
  const reduced = usePrefersReducedMotion();
  const [ref, on, seen] = useOnScreen<HTMLDivElement>(0.12);
  return (
    <div ref={ref} className="sb-root" data-in={seen} data-live={on && !reduced}>
      <div className="sb-bento">
        <FlowCard live={on && !reduced} reduced={reduced} onExplore={onExplore} />
        <ToolchainCard live={on && !reduced} reduced={reduced} onExplore={onExplore} />
        <RankCard seen={seen} onExplore={onExplore} />
      </div>
    </div>
  );
}

/* ── 1. Outcomes → DevOps → case studies ─────────────────────────────────────── */

// Where each outcome area sits around the photo, in the order the map lists them.
const ORBIT: Record<string, [number, number]> = {
  Automation: [112, 30],
  Security: [50, 64],
  "Cost Optimization": [174, 64],
  Observability: [64, 146],
  Infrastructure: [160, 146],
};
const HUB: [number, number] = [112, 95];
const L1 = "M131,90 C196,90 214,102 262,102";
const L2 = "M131,100 C190,100 210,122 262,122";
const R1 = "M386,102 C418,102 424,88 452,88";
const R2 = "M386,122 C418,122 424,138 452,138";

function FlowCard({ live, reduced, onExplore }: { live: boolean; reduced: boolean; onExplore: (id: string) => void }) {
  const router = useRouter();
  const uid = "sb" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const [sheet, setSheet] = React.useState(0);
  const [side, setSide] = React.useState<"" | "left" | "right">("");
  const [hot, setHot] = React.useState<string | null>(null);
  useTicker(live && side !== "right", 3200, () => setSheet((s) => s + 1));
  const at = (k: number) => CASES[((sheet - k) % CASES.length + CASES.length) % CASES.length];
  const front = at(0);
  const open = () => router.push(`/projects/${front.slug}`);
  const hotNode = hot ? nodeById(hot) : null;

  return (
    <div className="sb-frame sb-wide">
      <Brackets />
      <div className="sb-card" style={{ padding: 0, overflow: "hidden" }}>
        {/* On narrow screens the diagram keeps a readable size and the strip scrolls sideways */}
        <div className="sb-pan">
        <svg className="sb-diagram sb-flowmap" viewBox="0 0 640 190" role="group" aria-label="Five outcome areas flow through DevOps into case studies">
          <defs>
            <radialGradient id={uid + "glow"} cx="320" cy="112" r="200" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="hsl(var(--primary))" stopOpacity=".1" />
              <stop offset="1" stopColor="hsl(var(--primary))" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={uid + "rays"} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="hsl(var(--primary))" stopOpacity=".16" />
              <stop offset="1" stopColor="hsl(var(--primary))" stopOpacity="0" />
            </linearGradient>
            <clipPath id={uid + "face"}>
              <circle cx={HUB[0]} cy={HUB[1]} r="17" />
            </clipPath>
          </defs>
          <rect width="640" height="190" fill={`url(#${uid}glow)`} />
          {[-62, -38, -14, 14, 38, 62].map((a, i) => {
            const r = (d: number) => (d * Math.PI) / 180;
            const p = (d: number) => `${(324 + Math.sin(r(d)) * 270).toFixed(1)},${(112 - Math.cos(r(d)) * 270).toFixed(1)}`;
            return <path key={i} d={`M324,112 L${p(a)} L${p(a + 7)}Z`} fill={`url(#${uid}rays)`} className="sb-ray" style={{ animationDelay: `${i * 0.6}s` }} />;
          })}

          {/* Outcome areas around the photo */}
          <g onMouseEnter={() => setSide("left")} onMouseLeave={() => { setSide(""); setHot(null); }}>
            <rect x="14" y="4" width="200" height="180" fill="transparent" />
            {OUTCOMES.map((n) => {
              const [x, y] = ORBIT[n.id] ?? HUB;
              return <line key={"l" + n.id} x1={x} y1={y} x2={HUB[0]} y2={HUB[1]} className={"sb-spoke" + (hot === n.id ? " sb-spoke-on" : "")} />;
            })}
            <circle cx={HUB[0]} cy={HUB[1]} r="21" className="sb-hub-ring" />
            <image href="/img/avatar.jpg" x={HUB[0] - 17} y={HUB[1] - 17} width="34" height="34" clipPath={`url(#${uid}face)`} preserveAspectRatio="xMidYMid slice" />
            {OUTCOMES.map((n, i) => {
              const [x, y] = ORBIT[n.id] ?? HUB;
              const Glyph = n.lucide ? LUCIDE_ICONS[n.lucide] : undefined;
              const cases = projectsFor(n).length;
              return (
                <g
                  key={n.id}
                  className="sb-orb"
                  style={{ "--d": `${i * 70}ms` } as React.CSSProperties}
                  role="button"
                  tabIndex={0}
                  aria-label={`Explore ${labelOf(n)}`}
                  onMouseEnter={() => setHot(n.id)}
                  onFocus={() => setHot(n.id)}
                  onBlur={() => setHot(null)}
                  onClick={() => onExplore(n.id)}
                  onKeyDown={onKey(() => onExplore(n.id))}
                >
                  <g className="sb-orb-body" style={{ transformOrigin: `${x}px ${y}px` }}>
                    <rect x={x - 15} y={y - 15} width="30" height="30" rx="8" className="sb-node" />
                    {Glyph && <Glyph x={x - 8} y={y - 8} width={16} height={16} color={CAT_COLOR.outcome} strokeWidth={2} />}
                  </g>
                  {!reduced && cases > 0 && <circle cx={x + 11} cy={y - 11} r="2.6" className="sb-live" />}
                </g>
              );
            })}
            {hotNode && (
              // Above the top tiles, below the bottom ones, so it never covers the photo.
              <g
                className="sb-tip"
                transform={`translate(${(ORBIT[hotNode.id] ?? HUB)[0]},${(ORBIT[hotNode.id] ?? HUB)[1] + ((ORBIT[hotNode.id] ?? HUB)[1] > HUB[1] ? 29 : -23)})`}
              >
                {(() => {
                  const c = projectsFor(hotNode).length;
                  const text = `${labelOf(hotNode)} · ${c ? `${c} case stud${c === 1 ? "y" : "ies"}` : "explore"}`;
                  const w = text.length * 4.7 + 14;
                  return (
                    <>
                      <rect x={-w / 2} y="-10" width={w} height="15" rx="3" className="sb-tip-bg" />
                      <text x="0" y="0.5" textAnchor="middle" className="sb-tip-text">
                        {text}
                      </text>
                    </>
                  );
                })()}
              </g>
            )}
          </g>

          {/* Connectors with packets running along them */}
          {[L1, L2].map((d, i) => (
            <path key={d} d={d} className={"sb-flow" + (side === "left" ? " sb-flow-on" : "") + (i ? " sb-dash" : "")} />
          ))}
          {[R1, R2].map((d, i) => (
            <path key={d} d={d} className={"sb-flow" + (side === "right" ? " sb-flow-on" : "") + (i ? " sb-dash" : "")} />
          ))}
          {live &&
            [L1, L2, R1, R2].map((d, i) => (
              <circle key={"p" + i} r="2.3" className="sb-pkt">
                <animateMotion dur={`${2.2 + (i % 2) * 0.6}s`} begin={`${i * 0.35}s`} repeatCount="indefinite" path={d} />
              </circle>
            ))}

          {/* The hub chip */}
          <g transform="translate(262,90)">
            <rect x="-4" y="-4" width="132" height="52" rx="10" className={"sb-chip-halo" + (live ? " sb-breathe" : "")} />
            <rect width="124" height="44" rx="8" className="sb-node sb-chip" />
            <g transform="translate(12,13)" style={{ color: "hsl(var(--primary))" }}>
              <Workflow width={18} height={18} strokeWidth={2} />
            </g>
            <text x="38" y="20" className="sb-chip-k">
              DEVOPS
            </text>
            <text x="38" y="32" className="sb-chip-s">
              build · ship · run
            </text>
            <path d="M110 18l4 4-4 4" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.3" />
          </g>

          {/* Case studies, printing one after another; the front one opens */}
          <g onMouseEnter={() => setSide("right")} onMouseLeave={() => setSide("")}>
            {[2, 1, 0].map((k) => {
              const p = at(k);
              return (
                <g key={`${sheet - k}`} transform={`translate(${452 + k * 12},${36 - k * 10})`} opacity={1 - k * 0.28}>
                  <g
                    className={"sb-sheet" + (k === 0 ? " sb-sheet-new" : "")}
                    {...(k === 0
                      ? {
                          role: "link",
                          tabIndex: 0,
                          "aria-label": `Open the ${p.name} case study`,
                          onClick: open,
                          onKeyDown: onKey(open),
                        }
                      : { "aria-hidden": true })}
                  >
                    <rect width="152" height="110" rx="4" className="sb-paper" />
                    {k === 0 && (
                      <>
                        <text x="11" y="17" className="sb-mono">
                          {`CASE STUDY ${String((((sheet % CASES.length) + CASES.length) % CASES.length) + 1).padStart(2, "0")}/${String(CASES.length).padStart(2, "0")}`}
                        </text>
                        <foreignObject x="10" y="23" width="132" height="34">
                          <div className="sb-sheet-title">{p.name}</div>
                        </foreignObject>
                        <foreignObject x="10" y="58" width="132" height="14">
                          <div className="sb-sheet-metric">{p.metric}</div>
                        </foreignObject>
                        {[18, 26, 14, 30, 22, 34].map((h, j) => (
                          <rect key={j} x={12 + j * 12} y={102 - h * 0.7} width="7" height={h * 0.7} rx="1" className="sb-bar" style={{ opacity: 0.3 + j * 0.12 }} />
                        ))}
                        <text x="141" y="101" textAnchor="end" className="sb-open">
                          open →
                        </text>
                      </>
                    )}
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
        </div>
        <div className="sb-wide-copy">
          <div>
            <h3>Five outcomes, one loop</h3>
            <p>Infrastructure, security, cost, observability and automation all run through one DevOps practice. Select an area to explore it.</p>
          </div>
          <div>
            <h3>Shipped as case studies</h3>
            <p>The map ends in real systems with numbers to show for them. Select the front sheet to read one.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── 2. The toolchain ────────────────────────────────────────────────────────── */

const TILES: [number, number][] = [
  [66, 36],
  [66, 116],
  [234, 36],
  [234, 116],
];
const tilePath = (i: number) => {
  const [x, y] = TILES[i];
  const dir = x < 150 ? -1 : 1;
  return `M${150 + dir * 18},76 H${150 + dir * 42} V${y} H${x - dir * 16}`;
};

function ToolchainCard({ live, reduced, onExplore }: { live: boolean; reduced: boolean; onExplore: (id: string) => void }) {
  const [hover, setHover] = React.useState(-1);
  const [auto, setAuto] = React.useState(0);
  useTicker(live && hover < 0, 1800, () => setAuto((a) => (a + 1) % TOOLCHAIN.length));
  const on = hover >= 0 ? hover : reduced ? -1 : auto;
  const onNode = on >= 0 ? TOOLCHAIN[on] : null;
  const used = onNode ? projectsFor(onNode).map((p) => p.name) : [];

  return (
    <div className="sb-frame">
      <Brackets />
      <div className="sb-card">
        <svg className="sb-diagram" viewBox="0 0 300 152" role="group" aria-label="The core toolchain">
          {TOOLCHAIN.map((_, i) => (
            <path key={i} d={tilePath(i)} className={"sb-flow" + (on === i ? " sb-flow-on" : "")} />
          ))}
          {live && on >= 0 && (
            <circle key={on} r="2.3" className="sb-pkt">
              <animateMotion dur="1.1s" repeatCount="indefinite" path={tilePath(on)} />
            </circle>
          )}
          <g transform="translate(132,58)">
            <rect width="36" height="36" rx="9" className="sb-node sb-chip" />
            <g transform="translate(9,9)" style={{ color: "hsl(var(--primary))" }}>
              <Workflow width={18} height={18} strokeWidth={2} />
            </g>
          </g>
          {TOOLCHAIN.map((n, i) => {
            const [x, y] = TILES[i];
            const url = iconUrlOf(n);
            return (
              <g
                key={n.id}
                className={"sb-tool" + (on === i ? " sb-tool-on" : "")}
                role="button"
                tabIndex={0}
                aria-label={`Explore ${labelOf(n)}`}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(-1)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(-1)}
                onClick={() => onExplore(n.id)}
                onKeyDown={onKey(() => onExplore(n.id))}
                style={{ transformOrigin: `${x}px ${y}px` }}
              >
                <rect x={x - 16} y={y - 16} width="32" height="32" rx="8" className="sb-node sb-logo-plate" />
                {url ? (
                  <image href={url} x={x - 9} y={y - 9} width="18" height="18" />
                ) : (
                  <text x={x} y={y + 3} textAnchor="middle" className="sb-mono">
                    {labelOf(n).slice(0, 2)}
                  </text>
                )}
                <text x={x} y={y + (y < 76 ? -22 : 29)} textAnchor="middle" className={"sb-tool-label" + (on === i ? " sb-tool-label-on" : "")}>
                  {labelOf(n)}
                </text>
              </g>
            );
          })}
          <text x="150" y="112" textAnchor="middle" className="sb-mono sb-status">
            {onNode ? `${used.length} case stud${used.length === 1 ? "y" : "ies"}` : `${TOOLCHAIN.length} wired in`}
          </text>
        </svg>
        <div className="sb-copy">
          <h3>The toolchain</h3>
          <p>
            Terraform, Kubernetes, GitHub Actions and Prometheus do the heavy lifting, each wired into production work.
            {onNode && used.length > 0 && <span className="sb-used"> {labelOf(onNode)}: {used.join(", ")}.</span>}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ── 3. Most connected skills ────────────────────────────────────────────────── */

function RankCard({ seen, onExplore }: { seen: boolean; onExplore: (id: string) => void }) {
  const [hover, setHover] = React.useState(-1);
  const W = 300;
  const H = 136;
  const pad = 14;
  const max = RANKED[0]?.links || 1;
  const step = (W - pad * 2) / RANKED.length;
  const bw = step * 0.62;
  const i = hover >= 0 ? hover : 0;
  const pick = RANKED[i];
  const x = pad + i * step + step / 2;
  const top = (r: (typeof RANKED)[number]) => H - pad - ((r.links / max) * (H - pad * 2 - 18));
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(RANKED.length - 1, Math.floor((px - pad) / step))));
  };
  const label = pick ? `${labelOf(pick.node)} · ${pick.links} links` : "";
  const tw = label.length * 4.6 + 14;

  return (
    <div className="sb-frame">
      <Brackets />
      <div className="sb-card">
        <svg
          className="sb-diagram sb-rank"
          viewBox={`0 0 ${W} ${H + 4}`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(-1)}
          role="group"
          aria-label="The ten most connected skills on the map"
        >
          {[0.25, 0.5, 0.75].map((g) => (
            <line key={g} x1={pad} x2={W - pad} y1={pad + 18 + (H - pad * 2 - 18) * g} y2={pad + 18 + (H - pad * 2 - 18) * g} className="sb-grid" />
          ))}
          {RANKED.map((r, k) => {
            const y = top(r);
            const bx = pad + k * step + (step - bw) / 2;
            return (
              <g
                key={r.node.id}
                role="button"
                tabIndex={0}
                aria-label={`Explore ${labelOf(r.node)}, ${r.links} links`}
                onFocus={() => setHover(k)}
                onBlur={() => setHover(-1)}
                onClick={() => onExplore(r.node.id)}
                onKeyDown={onKey(() => onExplore(r.node.id))}
                className="sb-col"
              >
                <rect x={bx - (step - bw) / 2} y={pad} width={step} height={H - pad * 2} fill="transparent" />
                <rect
                  x={bx}
                  y={y}
                  width={bw}
                  height={H - pad - y}
                  rx="2.5"
                  className={"sb-rbar" + (k === i ? " sb-rbar-on" : "")}
                  style={
                    {
                      transformOrigin: `${bx + bw / 2}px ${H - pad}px`,
                      transitionDelay: seen ? `${k * 55}ms` : "0ms",
                      "--c": CAT_COLOR[r.node.cat],
                    } as React.CSSProperties
                  }
                  data-grown={seen}
                />
              </g>
            );
          })}
          <line x1={pad} x2={W - pad} y1={H - pad} y2={H - pad} className="sb-axis" />
          {pick && (
            <g className="sb-rtip" style={{ transform: `translate(${Math.min(W - tw / 2 - 4, Math.max(tw / 2 + 4, x))}px, ${top(pick) - 9}px)` }}>
              <rect x={-tw / 2} y="-11" width={tw} height="15" rx="3" className="sb-tip-bg" />
              <text x="0" y="-0.5" textAnchor="middle" className="sb-tip-text">
                {label}
              </text>
            </g>
          )}
        </svg>
        <div className="sb-copy">
          <h3>Most connected skills</h3>
          <p>Ranked by how many other skills each one links to on the map. {labelOf(RANKED[0].node)} sits at the centre of most of them.</p>
        </div>
      </div>
    </div>
  );
}

