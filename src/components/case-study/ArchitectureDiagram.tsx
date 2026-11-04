import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { PlayRegion } from "@/components/ui/play-card";
import { vars } from "@/components/projects/visual-kit";
import { CHEVRON_CLASS, SUMMARY_CLASS, diagramTiming } from "@/lib/case-study-system";
import {
  ARROW,
  describeConnections,
  diagramLayouts,
  flatLabel,
  parseFlowchart,
  type FlowLayout,
  type Flowchart,
  type LaidHead,
  type LaidNode,
} from "@/lib/flowchart";
import { cn } from "@/lib/utils";
import "./system.css";

export type ArchitectureComponent = { title: string; component: string; detail: string };

/**
 * The Architecture section of a case study: the project's Mermaid flowchart
 * (`detail.architectureMermaid`) drawn as a layered diagram, then its components
 * (`detail.architecture`) as small cards whose sentence opens on demand.
 *
 * The diagram is read and laid out on the server (src/lib/flowchart.ts), in the source's own
 * direction when it fits the column and top to bottom otherwise; phones always get a vertical one.
 * It plays once in view (and on hover): nodes appear rank by rank, then a packet runs along every
 * edge in rank order and lights the node it reaches. The SVG is decorative; a visually hidden list
 * of its connections is the text alternative. A source that cannot be read draws no diagram, and
 * the source itself is always one click away ("Mermaid source").
 */
export default function ArchitectureDiagram({ mermaid, components }: { mermaid?: string; components: ArchitectureComponent[] }) {
  const source = mermaid?.trim() || undefined;
  let chart: Flowchart | null = null;
  let layouts: ReturnType<typeof diagramLayouts> | null = null;
  try {
    chart = parseFlowchart(source);
    layouts = chart ? diagramLayouts(chart) : null;
  } catch {
    chart = null;
    layouts = null;
  }
  const drawn = chart && layouts ? { chart, ...layouts } : null;

  return (
    <div data-slot="architecture" className="space-y-4">
      {drawn && <Figure chart={drawn.chart} wide={drawn.wide} narrow={drawn.narrow} />}
      {!drawn && components.length > 0 && <Stack count={components.length} />}
      {components.length > 0 && <ComponentCards components={components} numbered={!drawn} />}
      {source && <SourceBlock source={source} open={!drawn && components.length === 0} />}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */

function Figure({ chart, wide, narrow }: { chart: Flowchart; wide: FlowLayout; narrow: FlowLayout | null }) {
  const connections = describeConnections(chart);
  const label = new Map(chart.nodes.map((n) => [n.id, flatLabel(n.label)]));
  const groups = chart.groups.map((g, k) => ({ ...g, k }));

  return (
    <figure data-tilt="1.5" className="rounded-xl border border-border/60 bg-secondary/40 p-3 sm:p-4">
      <PlayRegion threshold={0.25}>
        {narrow ? (
          <>
            <Diagram layout={wide} className="hidden md:block" />
            <Diagram layout={narrow} className="md:hidden" />
          </>
        ) : (
          <Diagram layout={wide} />
        )}
      </PlayRegion>
      {groups.length > 0 && (
        <ul aria-hidden="true" className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5">
          {groups.map((g) => (
            <li key={g.id} className="flex items-center gap-1.5 font-mono text-micro text-muted-foreground">
              <span className={cn("cx-swatch size-2.5 shrink-0 rounded-sm", `cx-g${g.k % 5}`)} />
              {g.title || g.id}
            </li>
          ))}
        </ul>
      )}
      <figcaption className="sr-only">
        <span>Diagram, {connections.length} connections:</span>
        <ol>
          {connections.map((c, k) => (
            <li key={k}>{c}</li>
          ))}
        </ol>
        {groups.length > 0 && (
          <span>
            Groups:{" "}
            {groups.map((g) => `${g.title || g.id}: ${g.nodes.map((id) => label.get(id)).join(", ")}`).join("; ")}.
          </span>
        )}
      </figcaption>
    </figure>
  );
}

function Diagram({ layout, className }: { layout: FlowLayout; className?: string }) {
  const t = diagramTiming(layout);
  const byId = new Map(layout.nodes.map((n) => [n.id, n]));
  const lf = layout.labelFontSize;
  const llh = layout.labelLineHeight;

  return (
    <svg
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      width={layout.width}
      height={layout.height}
      className={cn("mx-auto h-auto w-full max-w-full overflow-visible", className)}
      style={{ maxWidth: layout.width }}
      focusable="false"
      data-direction={layout.direction}
    >
      {layout.edges.map((e, k) => (
        <g key={`e${k}`} className="cx-edge" style={vars({ "--d": `${t.edge(e)}s` })}>
          <path d={e.d} className={cn("cx-line", e.stroke === "dotted" && "cx-line-dot", e.stroke === "thick" && "cx-line-thick")} />
          {e.heads.map((h, j) => (
            <Head key={j} head={h} />
          ))}
        </g>
      ))}

      {layout.edges.map((e, k) =>
        e.label ? (
          <g key={`l${k}`} className="cx-edge" style={vars({ "--d": `${t.edge(e)}s` })}>
            <rect x={e.label.x - e.label.w / 2} y={e.label.y - e.label.h / 2} width={e.label.w} height={e.label.h} rx={4} className="cx-elabel-bg" />
            <text className="cx-elabel font-mono" fontSize={lf} textAnchor="middle">
              {e.label.lines.map((line, j) => (
                <tspan key={j} x={e.label!.x} y={e.label!.y - (e.label!.lines.length * llh) / 2 + llh * j + llh / 2 + lf * 0.35}>
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        ) : null,
      )}

      {layout.nodes.map((n) => (
        <g key={n.id} className="cx-node" style={vars({ "--d": `${t.node(n)}s` })}>
          <Shape node={n} className="cx-shape" lineClass="cx-shape-line" />
          {n.group !== undefined && <Shape node={n} className={cn("cx-tint", `cx-g${n.group % 5}`)} lineClass={cn("cx-tint-line", `cx-g${n.group % 5}`)} />}
          <NodeText node={n} fontSize={layout.fontSize} lineHeight={layout.lineHeight} />
        </g>
      ))}

      {/* Arrivals: each edge lights its target as its packet lands. */}
      {layout.edges.map((e, k) => {
        const n = byId.get(e.to)!;
        return <rect key={`g${k}`} x={n.x - 3} y={n.y - 3} width={n.w + 6} height={n.h + 6} rx={10} className="cx-glow" style={vars({ "--d": `${t.glow(e)}s` })} />;
      })}
      {layout.edges.map((e, k) => {
        const v: Record<string, string> = { "--d": `${t.packet(e)}s` };
        e.waypoints.forEach(([x, y], j) => {
          v[`--x${j}`] = `${x}px`;
          v[`--y${j}`] = `${y}px`;
        });
        return (
          <g key={`p${k}`} className="cx-pkt" style={vars(v)}>
            <circle r={7} className="cx-pkt-halo" />
            <circle r={3.5} className="cx-pkt-dot" />
          </g>
        );
      })}
    </svg>
  );
}

function Head({ head }: { head: LaidHead }) {
  const [tx, ty] = head.tip;
  const [dx, dy] = head.dir;
  const bx = tx - dx * ARROW;
  const by = ty - dy * ARROW;
  const px = -dy;
  const py = dx;
  if (head.kind === "circle") return <circle cx={tx - dx * 3.5} cy={ty - dy * 3.5} r={3.5} className="cx-head-open" />;
  if (head.kind === "cross") {
    const cx = tx - dx * 4;
    const cy = ty - dy * 4;
    return <path d={`M${cx - 3.5},${cy - 3.5}L${cx + 3.5},${cy + 3.5}M${cx - 3.5},${cy + 3.5}L${cx + 3.5},${cy - 3.5}`} className="cx-line" />;
  }
  return <polygon points={`${tx},${ty} ${bx + px * 4.5},${by + py * 4.5} ${bx - px * 4.5},${by - py * 4.5}`} className="cx-head" />;
}

/** The node's outline in its Mermaid shape (a cylinder for a database). */
function Shape({ node, className, lineClass }: { node: LaidNode; className: string; lineClass: string }) {
  const { x, y, w, h } = node;
  const r = (v: number) => Math.round(v * 100) / 100;
  switch (node.shape) {
    case "database": {
      const ry = 5;
      const rx = w / 2;
      return (
        <>
          <path
            d={`M${x},${y + ry}A${r(rx)},${ry} 0 0 1 ${r(x + w)},${y + ry}V${r(y + h - ry)}A${r(rx)},${ry} 0 0 1 ${x},${r(y + h - ry)}Z`}
            className={className}
          />
          <path d={`M${x},${y + ry}A${r(rx)},${ry} 0 0 0 ${r(x + w)},${y + ry}`} className={lineClass} />
        </>
      );
    }
    case "diamond":
    case "hexagon": {
      const k = Math.min(12, h / 2);
      return <polygon points={`${x},${r(y + h / 2)} ${r(x + k)},${y} ${r(x + w - k)},${y} ${r(x + w)},${r(y + h / 2)} ${r(x + w - k)},${r(y + h)} ${r(x + k)},${r(y + h)}`} className={className} />;
    }
    case "flag":
      return <polygon points={`${x},${y} ${r(x + w)},${y} ${r(x + w)},${r(y + h)} ${x},${r(y + h)} ${r(x + 8)},${r(y + h / 2)}`} className={className} />;
    case "parallelogram":
      return <polygon points={`${r(x + 8)},${y} ${r(x + w)},${y} ${r(x + w - 8)},${r(y + h)} ${x},${r(y + h)}`} className={className} />;
    case "subroutine":
      return (
        <>
          <rect x={x} y={y} width={w} height={h} rx={4} className={className} />
          <path d={`M${r(x + 5)},${y}V${r(y + h)}M${r(x + w - 5)},${y}V${r(y + h)}`} className={lineClass} />
        </>
      );
    default: {
      const rx = node.shape === "stadium" || node.shape === "circle" ? h / 2 : node.shape === "round" ? Math.min(14, h / 2) : 7;
      return <rect x={x} y={y} width={w} height={h} rx={r(rx)} className={className} />;
    }
  }
}

function NodeText({ node, fontSize, lineHeight }: { node: LaidNode; fontSize: number; lineHeight: number }) {
  const top = node.shape === "database" ? node.y + 4 : node.y;
  const block = node.lines.length * lineHeight;
  const first = top + (node.h - block) / 2;
  const cx = Math.round((node.x + node.w / 2) * 100) / 100;
  return (
    <text className="cx-label font-mono" fontSize={fontSize} textAnchor="middle">
      {node.lines.map((line, j) => (
        <tspan key={j} x={cx} y={Math.round((first + lineHeight * j + lineHeight / 2 + fontSize * 0.35) * 100) / 100}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

/* ------------------------------------------------------------------------------------------ */

/** No diagram: the components as a stack of layers that drop into place, numbered like the cards. */
function Stack({ count }: { count: number }) {
  const n = Math.min(count, 6);
  return (
    <PlayRegion className="flex flex-col items-center gap-1 py-1">
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          style={{ ...vars({ "--i": i }), width: `${100 - (n - 1 - i) * 8}%` }}
          className="cx-slab flex h-6 max-w-sm items-center justify-between rounded-md border border-border bg-card px-2 shadow-e1"
        >
          <span className="font-mono text-micro text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
          <span className={cn("h-1.5 w-1/3 rounded-sm", i === n - 1 ? "bg-primary/60" : "bg-muted")} />
        </span>
      ))}
    </PlayRegion>
  );
}

function ComponentCards({ components, numbered }: { components: ArchitectureComponent[]; numbered: boolean }) {
  return (
    <ul className={cn("grid items-start gap-3 sm:grid-cols-2", components.length === 3 && "md:grid-cols-3")}>
      {components.map((c, i) => (
        <li key={`${i}-${c.title}`} className="min-w-0 rounded-xl border border-border bg-card p-3.5 shadow-e1">
          <div className="flex items-start gap-2">
            {numbered && (
              <span aria-hidden="true" className="mt-0.5 font-mono text-micro text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
            )}
            <span className="min-w-0 rounded-md bg-secondary px-1.5 py-0.5 font-mono text-micro text-muted-foreground [overflow-wrap:anywhere]">
              {c.component}
            </span>
          </div>
          <h3 className="mt-2 text-ui font-semibold leading-snug text-foreground">{c.title}</h3>
          <Disclosure summary="How">
            <p className="text-small leading-relaxed text-muted-foreground">{c.detail}</p>
          </Disclosure>
        </li>
      ))}
    </ul>
  );
}

function Disclosure({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  return (
    <details className="group/disc mt-2">
      <summary className={SUMMARY_CLASS}>
        <ChevronRight aria-hidden="true" className={CHEVRON_CLASS} />
        {summary}
      </summary>
      <div className="mt-1.5">{children}</div>
    </details>
  );
}

function SourceBlock({ source, open }: { source: string; open: boolean }) {
  return (
    <details open={open} className="group/src rounded-xl border border-term-line bg-term">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-xl px-4 py-2.5 font-mono text-caption text-term-fg-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-term-accent motion-safe:[@media(hover:hover)]:hover:text-term-fg [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 transition-transform duration-standard group-open/src:rotate-90" />
        Mermaid source
      </summary>
      <div className="px-4 pb-4">
        <p className="mb-3 text-xs leading-relaxed text-term-fg-2">
          Paste into{" "}
          <a href="https://mermaid.live" className="font-medium text-term-accent underline" target="_blank" rel="noreferrer">
            mermaid.live
          </a>{" "}
          to edit the diagram.
        </p>
        <pre
          tabIndex={0}
          role="region"
          aria-label="Mermaid diagram source"
          className="max-h-[420px] overflow-auto rounded font-mono text-micro leading-relaxed text-term-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-term-accent sm:text-xs"
        >
          {source}
        </pre>
      </div>
    </details>
  );
}
