"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  drag as d3Drag,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  select,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3";
import { Compass } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import {
  CAT_COLOR,
  CAT_LABEL,
  LUCIDE_ICONS,
  SKILL_LINKS,
  SKILL_NODES,
  distFromStart,
  edgeKey,
  iconUrlOf,
  infoFor,
  labelOf,
  neighborIds,
  nodeById,
  projectsFor,
  routeTo,
  type Cat,
  type SkillNode,
} from "@/lib/skill-graph";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";

interface GraphNode extends SimulationNodeDatum {
  id: string;
  cat: Cat;
  r: number;
}

interface GraphLink extends SimulationLinkDatum<GraphNode> {
  strength: number;
}

const LEGEND: { cat: Exclude<Cat, "hub">; label: string }[] = [
  { cat: "language", label: "Languages" },
  { cat: "platform", label: "Platforms" },
  { cat: "tool", label: "Tools" },
  { cat: "outcome", label: "Outcomes" },
];

// Where each category settles, as a fraction of the canvas radius (0 = centre).
const RING: Record<Cat, number> = {
  hub: 0,
  outcome: 0.3,
  platform: 0.54,
  tool: 0.76,
  language: 0.93,
};

const radiusFor = (cat: Cat, compact: boolean): number => {
  const base = { hub: 30, outcome: 20, platform: 17, tool: 15, language: 15 }[cat];
  return compact ? Math.round(base * 0.8) : base;
};

type Tone = "active" | "route" | "near" | "dim" | "rest";

export default function SkillDependenciesGraph({
  hideHeader = false,
  onExplore,
}: {
  /** Skip the section header/wrapper when a parent already renders one. */
  hideHeader?: boolean;
  /** Offer a way to jump into the step-by-step explorer from a node. */
  onExplore?: (id: string) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<SVGGElement>(null);
  const simRef = useRef<Simulation<GraphNode, GraphLink> | null>(null);
  const nodesRef = useRef<GraphNode[]>([]);
  const linksRef = useRef<GraphLink[]>([]);
  const nodeEls = useRef<(SVGGElement | null)[]>([]);
  const linkEls = useRef<(SVGLineElement | null)[]>([]);

  const [width, setWidth] = useState(0);
  const [version, setVersion] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);

  const compact = width > 0 && width < 520;
  const height = useMemo(() => {
    if (!width) return 0;
    if (compact) return Math.round(Math.min(680, Math.max(500, width * 1.55)));
    return Math.round(Math.min(660, Math.max(440, width * 0.6)));
  }, [width, compact]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    // Measure right away; the observer's first callback arrives a frame later (or never in a hidden tab).
    setWidth(Math.round(el.clientWidth));
    const ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      setWidth((prev) => (Math.abs(prev - w) > 1 ? w : prev));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Lay the graph out for the current size: deterministic start, settled before first paint.
  useEffect(() => {
    if (!width || !height) return;
    const cx = width / 2;
    const cy = height / 2;
    const margin = compact ? 24 : 38;
    const Rx = Math.max(60, width / 2 - margin);
    const Ry = Math.max(60, height / 2 - margin - 6);

    const nodes: GraphNode[] = SKILL_NODES.map((n, i) => {
      const angle = i * 2.399963;
      const ring = RING[n.cat];
      return {
        id: n.id,
        cat: n.cat,
        r: radiusFor(n.cat, compact),
        x: cx + Math.cos(angle) * Rx * ring,
        y: cy + Math.sin(angle) * Ry * ring,
        ...(n.cat === "hub" ? { fx: cx, fy: cy } : {}),
      };
    });
    const links: GraphLink[] = SKILL_LINKS.map((l) => ({ source: l.source, target: l.target, strength: l.strength }));

    // Pull every node toward its category's ring (an ellipse, so wide screens are used fully).
    const ringForce = () => {
      for (const n of nodes) {
        if (n.fx != null) continue;
        const dx = ((n.x ?? cx) - cx) / Rx;
        const dy = ((n.y ?? cy) - cy) / Ry;
        const d = Math.hypot(dx, dy) || 1e-6;
        const k = (RING[n.cat] - d) * 0.2;
        n.vx = (n.vx ?? 0) + (dx / d) * k * Rx;
        n.vy = (n.vy ?? 0) + (dy / d) * k * Ry;
      }
    };

    const minR = Math.min(Rx, Ry);
    const sim = forceSimulation<GraphNode>(nodes)
      .force(
        "link",
        forceLink<GraphNode, GraphLink>(links)
          .id((d) => d.id)
          .distance((l) => 40 + (1.05 - l.strength) * minR * 0.45)
          .strength((l) => 0.015 + 0.04 * l.strength),
      )
      .force("charge", forceManyBody<GraphNode>().strength(-Math.max(60, minR * 0.45)))
      .force("collide", forceCollide<GraphNode>().radius((d) => d.r + (compact ? 12 : 14)).iterations(4))
      .force("ring", ringForce)
      .velocityDecay(0.42)
      .stop();

    for (let i = 0; i < 480; i++) sim.tick();

    const keep = (n: GraphNode) => {
      const pad = n.r + 4;
      n.x = Math.max(pad, Math.min(width - pad, n.x ?? cx));
      n.y = Math.max(pad, Math.min(height - pad - 14, n.y ?? cy));
    };
    nodes.forEach(keep);

    const paint = () => {
      nodes.forEach((n, i) => {
        keep(n);
        nodeEls.current[i]?.setAttribute("transform", `translate(${n.x?.toFixed(1)},${n.y?.toFixed(1)})`);
      });
      links.forEach((l, i) => {
        const s = l.source as GraphNode;
        const t = l.target as GraphNode;
        const el = linkEls.current[i];
        if (!el) return;
        el.setAttribute("x1", (s.x ?? 0).toFixed(1));
        el.setAttribute("y1", (s.y ?? 0).toFixed(1));
        el.setAttribute("x2", (t.x ?? 0).toFixed(1));
        el.setAttribute("y2", (t.y ?? 0).toFixed(1));
      });
    };
    sim.on("tick", paint);

    simRef.current?.stop();
    simRef.current = sim;
    nodesRef.current = nodes;
    linksRef.current = links;
    setVersion((v) => v + 1);

    return () => {
      sim.stop();
    };
  }, [width, height, compact]);

  // Drag nodes (taps still select; d3-drag swallows the click only after a real drag).
  useEffect(() => {
    const g = groupRef.current;
    const sim = simRef.current;
    if (!g || !sim || !version) return;
    const behaviour = d3Drag<SVGGElement, GraphNode>()
      .on("start", (event, d) => {
        if (!event.active) sim.alphaTarget(0.25).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on("drag", (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on("end", (event, d) => {
        if (!event.active) sim.alphaTarget(0);
        if (d.cat !== "hub") {
          d.fx = null;
          d.fy = null;
        } else {
          d.fx = width / 2;
          d.fy = height / 2;
        }
      });
    select(g).selectAll<SVGGElement, GraphNode>("g.sg-node").data(nodesRef.current).call(behaviour);
  }, [version, width, height]);

  const activeId = hovered ?? pinned;
  const route = useMemo(() => (activeId ? routeTo(activeId) : null), [activeId]);
  const near = useMemo(() => (activeId ? neighborIds(activeId) : null), [activeId]);

  const toneOf = (id: string): Tone => {
    if (!activeId) return "rest";
    if (id === activeId) return "active";
    if (route?.nodes.has(id)) return "route";
    if (near?.has(id)) return "near";
    return "dim";
  };

  const activeNode = activeId ? nodeById(activeId) : undefined;
  const info = activeNode ? infoFor(activeNode) : null;
  const cases = activeNode ? projectsFor(activeNode).slice(0, 2) : [];

  const togglePin = useCallback((id: string) => setPinned((p) => (p === id ? null : id)), []);

  return (
    <section id={hideHeader ? undefined : "skill-graph"} className="flex scroll-mt-28 flex-col gap-6">
      {!hideHeader && (
        <SectionHeader
          title="skill dependencies"
          description="How my technologies and skills interconnect (hover, tap or drag nodes to explore)"
        />
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-card p-2 shadow-sm dark:border-border/50 dark:bg-card/50 sm:p-4">
        <div ref={wrapRef} className="w-full" style={{ minHeight: height || 440 }}>
          {width > 0 && height > 0 && version > 0 && (
            <svg
              viewBox={`0 0 ${width} ${height}`}
              width={width}
              height={height}
              className="block max-w-full select-none"
              role="group"
              aria-label="Skill dependency graph"
            >
              <defs>
                <clipPath id="sg-clip" clipPathUnits="objectBoundingBox">
                  <circle cx="0.5" cy="0.5" r="0.5" />
                </clipPath>
              </defs>

              <g ref={groupRef}>
                <g>
                  {linksRef.current.map((l, i) => {
                    const s = l.source as GraphNode;
                    const t = l.target as GraphNode;
                    const key = edgeKey(s.id, t.id);
                    const onRoute = !!route?.edges.has(key);
                    const touching = !!activeId && (s.id === activeId || t.id === activeId);
                    const faded = !!activeId && !onRoute && !touching;
                    // Dashes should travel from the centre outward, whichever way the link is stored.
                    const outward = distFromStart(s.id) <= distFromStart(t.id);
                    return (
                      <line
                        key={key}
                        ref={(el) => {
                          linkEls.current[i] = el;
                        }}
                        x1={s.x}
                        y1={s.y}
                        x2={t.x}
                        y2={t.y}
                        stroke={onRoute || touching ? "#10b981" : "hsl(var(--muted-foreground))"}
                        strokeOpacity={onRoute ? 1 : touching ? 0.5 : faded ? 0.06 : 0.16 + l.strength * 0.2}
                        strokeWidth={onRoute ? 2.6 : touching ? 1.5 : 0.8 + l.strength * 0.8}
                        strokeLinecap="round"
                        style={{
                          transition: "stroke-opacity .25s, stroke-width .25s",
                          ...(onRoute
                            ? {
                                strokeDasharray: "5 7",
                                animation: `${outward ? "flow-dash" : "flow-dash-rev"} 0.9s linear infinite`,
                              }
                            : null),
                        }}
                      />
                    );
                  })}
                </g>

                <g>
                  {nodesRef.current.map((n, i) => {
                    const data = nodeById(n.id) as SkillNode;
                    const tone = toneOf(n.id);
                    const color = CAT_COLOR[n.cat];
                    const brandUrl = iconUrlOf(data);
                    const Lucide = data.lucide ? LUCIDE_ICONS[data.lucide] : undefined;
                    const isHub = n.cat === "hub";
                    const iconSize = Math.round(n.r * 1.15);
                    const label = labelOf(data);
                    const scale = tone === "active" ? 1.16 : tone === "route" ? 1.07 : 1;
                    return (
                      <g
                        key={n.id}
                        ref={(el) => {
                          nodeEls.current[i] = el;
                        }}
                        className="sg-node cursor-grab outline-none active:cursor-grabbing"
                        transform={`translate(${(n.x ?? 0).toFixed(1)},${(n.y ?? 0).toFixed(1)})`}
                        role="button"
                        tabIndex={0}
                        aria-label={`${n.id}${infoFor(data).text ? `: ${infoFor(data).text}` : ""}`}
                        aria-pressed={pinned === n.id}
                        onMouseEnter={() => setHovered(n.id)}
                        onMouseLeave={() => setHovered(null)}
                        onFocus={() => setHovered(n.id)}
                        onBlur={() => setHovered(null)}
                        onClick={() => togglePin(n.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            togglePin(n.id);
                          }
                        }}
                      >
                        {/* Fixed hit target: does not scale, float or grow a halo, so hover cannot flicker */}
                        <circle r={n.r + 7} fill="transparent" />
                        <g
                          style={{
                            opacity: tone === "dim" ? 0.14 : tone === "near" ? 0.6 : 1,
                            transition: "opacity .25s",
                          }}
                        >
                          <g
                            style={{
                              animation: `node-pop .55s cubic-bezier(0.34,1.56,0.64,1) ${i * 22}ms both`,
                            }}
                          >
                            <g
                              style={{
                                animation: `tile-float ${3.6 + (i % 4) * 0.5}s ease-in-out ${(i % 7) * 0.35}s infinite`,
                              }}
                            >
                              <g
                                style={{
                                  transform: `scale(${scale})`,
                                  transition: "transform .25s cubic-bezier(0.22,1,0.36,1)",
                                }}
                              >
                                {(tone === "active" || tone === "route") && (
                                  <circle r={n.r + (tone === "active" ? 8 : 6)} fill="#10b981" opacity={tone === "active" ? 0.22 : 0.16} />
                                )}
                                {isHub ? (
                                  <>
                                    <circle r={n.r + 3} fill="hsl(var(--background))" stroke={color} strokeWidth={2.5} />
                                    <image
                                      href="/img/avatar.jpg"
                                      x={-n.r}
                                      y={-n.r}
                                      width={n.r * 2}
                                      height={n.r * 2}
                                      preserveAspectRatio="xMidYMid slice"
                                      clipPath="url(#sg-clip)"
                                    />
                                  </>
                                ) : Lucide ? (
                                  <>
                                    <circle r={n.r} fill={color} stroke="hsl(var(--background))" strokeWidth={2} />
                                    <Lucide
                                      x={-iconSize / 2}
                                      y={-iconSize / 2}
                                      width={iconSize}
                                      height={iconSize}
                                      color="#fff"
                                      strokeWidth={2}
                                      aria-hidden="true"
                                    />
                                  </>
                                ) : (
                                  <>
                                    <circle r={n.r} fill="#fff" stroke={color} strokeWidth={2.5} />
                                    {brandUrl && (
                                      <image
                                        href={brandUrl}
                                        x={-iconSize / 2}
                                        y={-iconSize / 2}
                                        width={iconSize}
                                        height={iconSize}
                                        pointerEvents="none"
                                      />
                                    )}
                                  </>
                                )}
                                <text
                                  y={n.r + (isHub ? 17 : 13)}
                                  textAnchor="middle"
                                  fontSize={compact ? 9 : 10.5}
                                  fontWeight={isHub || n.cat === "outcome" || tone === "active" || tone === "route" ? 700 : 600}
                                  fill="hsl(var(--foreground))"
                                  stroke="hsl(var(--background))"
                                  strokeWidth={3}
                                  strokeLinejoin="round"
                                  paintOrder="stroke"
                                  pointerEvents="none"
                                >
                                  {label}
                                </text>
                              </g>
                            </g>
                          </g>
                        </g>
                      </g>
                    );
                  })}
                </g>
              </g>
            </svg>
          )}
        </div>

        {/* Reads the hovered / selected node: route from the centre, description, case studies */}
        <div
          aria-live="polite"
          className="min-h-[14rem] rounded-xl border border-border/60 bg-background/60 px-3.5 py-3 text-xs sm:min-h-[8.5rem] sm:text-small"
        >
          {activeNode && info && route ? (
            <div className="flex flex-col gap-2">
              <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-micro text-muted-foreground">
                {route.chain.map((id, k) => (
                  <li key={id} className="flex items-center gap-1">
                    {k > 0 && <Icon name="chevron_right" size={12} className="opacity-60" />}
                    <span className={cn(id === activeNode.id && "font-semibold text-foreground")}>
                      {labelOf(nodeById(id) as SkillNode)}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="flex flex-wrap items-center gap-x-2 font-semibold text-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full" style={{ background: CAT_COLOR[activeNode.cat] }} />
                      {activeNode.id}
                    </span>
                    <span className="text-micro font-normal text-muted-foreground">{CAT_LABEL[activeNode.cat]}</span>
                    {info.level != null && (
                      <span className="font-mono text-micro font-normal text-muted-foreground">{info.level}/100</span>
                    )}
                  </p>
                  {info.text && <p className="mt-0.5 line-clamp-2 leading-relaxed text-muted-foreground">{info.text}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {cases.map((p) => (
                    <Link
                      key={p.slug}
                      href={`/projects/${p.slug}`}
                      className="rounded-full border border-border/70 bg-card px-3 py-1.5 text-caption font-medium text-foreground transition-colors hover:border-primary/50 hover:text-accent-text"
                    >
                      {p.name}
                    </Link>
                  ))}
                  {onExplore && (
                    <button
                      type="button"
                      onClick={() => onExplore(activeNode.id)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1.5 text-caption font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Compass className="size-3.5" aria-hidden="true" />
                      Explore from here
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="py-1 text-muted-foreground">
              Hover, tap or focus a node to trace its route back to the centre. Drag to rearrange.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-border/50 pt-3">
          {LEGEND.map(({ cat, label }) => (
            <div key={cat} className="flex items-center gap-2">
              <span className="size-3 rounded-full" style={{ background: CAT_COLOR[cat] }} />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
