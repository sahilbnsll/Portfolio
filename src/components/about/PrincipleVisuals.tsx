import type { CSSProperties } from "react";
import { Archive, Box, Check, ChevronRight, Database, Server, Zap } from "lucide-react";
import type { PrincipleId } from "@/data/philosophy";
import "./principles.css";

/**
 * The pictures over the four principles on /about. Each plays its principle once as a short story:
 * pods replaced while their state stays put; a node lost and routed around; an alert giving way to a
 * trace; a plan typed, applied and lit up. Decorative, drawn from the theme's inks, transform and
 * opacity only (principles.css), and at rest each one is the finished story.
 */

/** Delay or index passed to the stylesheet: `--i` is an index, `--d` a delay, `--t` a duration. */
const vars = (v: Record<string, string | number>) => v as CSSProperties;

// ── Stateless by Default ────────────────────────────────────────────────────────────────────────
const PODS = [
  { from: "a1f3", to: "7c2e" },
  { from: "b2d9", to: "e41b" },
  { from: "c3a7", to: "90fd" },
];

function Pod({ id, fresh }: { id: string; fresh?: boolean }) {
  return (
    <span
      className={`flex h-11 w-full items-center justify-center gap-1.5 border-2 bg-paper ${fresh ? "border-accent" : "border-frame"}`}
    >
      <Box className={`size-4 ${fresh ? "text-accent" : "text-ink-2"}`} />
      <span className="font-mono text-[0.7rem] text-ink-2">{id}</span>
    </span>
  );
}

function Stateless() {
  return (
    <div className="flex h-full flex-col items-center justify-center px-5">
      <div className="grid w-full max-w-[27rem] grid-cols-3 gap-3">
        {PODS.map((pod, i) => (
          <div key={pod.to} className="flex flex-col items-center">
            <div className="relative h-11 w-full max-w-[7rem]">
              <span style={vars({ "--i": i })} className="ph-old absolute inset-0">
                <Pod id={pod.from} />
              </span>
              <span style={vars({ "--i": i })} className="ph-new absolute inset-0">
                <Pod id={pod.to} fresh />
              </span>
              <span style={vars({ "--i": i })} className="ph-ring pointer-events-none absolute inset-0 ring-2 ring-accent" />
            </div>
            {/* The new pod reconnects to the same state: a dot runs up the line from the store. */}
            <div className="relative h-6 w-px bg-frame">
              <span style={vars({ "--i": i })} className="ph-flow absolute left-[-2px] top-0 size-[5px] rounded-full bg-accent" />
            </div>
          </div>
        ))}
      </div>
      <div className="flex w-full max-w-[27rem] items-center justify-between gap-2 border border-accent bg-paper px-3.5 py-2.5 text-accent">
        {[
          { Icon: Database, label: "database" },
          { Icon: Zap, label: "cache" },
          { Icon: Archive, label: "object store" },
        ].map(({ Icon, label }) => (
          <span key={label} className="flex items-center gap-1.5 font-mono text-[0.7rem]">
            <Icon className="size-4" />
            {label}
          </span>
        ))}
      </div>
      <p className="relative mt-3 h-4 w-full text-center font-mono text-[0.7rem] text-ink-2">
        <span style={vars({ "--t": "4.4s" })} className="ph-cap-out absolute inset-0">
          rolling out a new version…
        </span>
        <span style={vars({ "--t": "0.6s", "--d": "4.2s" })} className="ph-cap-in absolute inset-0">
          3 pods replaced, state untouched
        </span>
      </p>
    </div>
  );
}

// ── Design for Failure ──────────────────────────────────────────────────────────────────────────
const NODES = [
  // Packet delays per node (seconds). Node b takes none while it is down (about 1.7s to 4.3s), and the
  // others take more, which is the reroute.
  { name: "a", packets: [0.2, 1.0, 2.0, 2.6, 3.3, 3.9] },
  { name: "b", packets: [0.5, 1.3, 4.6] },
  { name: "c", packets: [0.8, 1.6, 2.3, 2.9, 3.6, 4.2] },
];

function Failure() {
  return (
    <div className="flex h-full flex-col items-center justify-center px-4">
      <span className=" border border-frame bg-paper px-2 py-0.5 font-mono text-[0.7rem] text-ink-2 ">load balancer</span>
      <div className="grid w-full max-w-[14rem] grid-cols-3 gap-3">
        {NODES.map(({ name, packets }) => {
          const b = name === "b";
          return (
            <div key={name} className="flex flex-col items-center">
              <div className={`relative h-7 w-px bg-frame ${b ? "ph-dim" : ""}`}>
                {packets.map((d) => (
                  <span key={d} style={vars({ "--d": `${d}s` })} className="ph-pkt absolute left-[-2px] top-0 size-[5px] rounded-full bg-accent" />
                ))}
              </div>
              <span className={`relative grid size-11 place-items-center border border-frame bg-paper  ${b ? "ph-dim" : ""}`}>
                <Server className="size-[1.125rem] text-ink-2" />
                <span className={`absolute right-1 top-1 size-2 rounded-full bg-accent ${b ? "ph-ok" : ""}`} />
                {b && <span className="ph-bad absolute right-1 top-1 size-2 rounded-full bg-[#dc2626]" />}
              </span>
              <span className="mt-1.5 font-mono text-[0.7rem] text-ink-2">node-{name}</span>
            </div>
          );
        })}
      </div>
      <p className="relative mt-3 h-4 w-full text-center font-mono text-[0.7rem] text-ink-2">
        <span style={vars({ "--t": "1.8s" })} className="ph-cap-out absolute inset-0">
          3 nodes, balanced
        </span>
        <span style={vars({ "--t": "3s", "--d": "1.5s" })} className="ph-cap-blink absolute inset-0">
          node-b down, rerouted
        </span>
        <span style={vars({ "--t": "0.6s", "--d": "4.3s" })} className="ph-cap-in absolute inset-0">
          recovered, nobody noticed
        </span>
      </p>
    </div>
  );
}

// ── Observability > Monitoring ──────────────────────────────────────────────────────────────────
const LATENCY = [26, 30, 24, 32, 28, 34, 30, 38, 46, 62, 80, 100]; // percent of the chart height
const SPANS = [
  { name: "GET /checkout", left: 0, width: 100 },
  { name: "auth", left: 4, width: 16 },
  { name: "cart", left: 22, width: 22 },
  { name: "db.query", left: 46, width: 50, slow: true },
] as const;

function Observability() {
  return (
    <div className="relative h-full">
      {/* What monitoring tells you: it is slower, and an alert fires. */}
      <div className="ph-mon absolute inset-0 flex flex-col justify-center gap-2.5 px-5">
        <div className="flex items-center justify-between font-mono text-[0.7rem] text-ink-2">
          <span>monitoring</span>
          <span style={vars({ "--d": "1.5s" })} className="ph-pop border-2 border-[#dc2626] bg-paper px-1.5 py-px text-ink">
            alert
          </span>
        </div>
        <div className="flex h-16 items-end gap-1">
          {LATENCY.map((h, i) => (
            <span
              key={i}
              style={vars({ height: `${h}%`, "--i": i })}
              className={`ph-bar flex-1  ${i >= LATENCY.length - 3 ? "bg-[#dc2626]" : "bg-ink/70"}`}
            />
          ))}
        </div>
        <p className="font-mono text-[0.7rem] text-ink-2">p95 latency is up, but where?</p>
      </div>

      {/* What observability tells you: where. */}
      <div className="ph-trace absolute inset-0 flex flex-col justify-center gap-2 px-4">
        <div className="mb-0.5 flex items-center justify-between font-mono text-[0.7rem] text-ink-2">
          <span>observability · trace</span>
          <span style={vars({ "--d": "4.3s" })} className="ph-pop border-2 border-accent bg-paper px-1.5 py-px text-ink">
            slow: db.query
          </span>
        </div>
        {SPANS.map((s, i) => (
          <div key={s.name} className="flex items-center gap-2">
            <span className="w-[5.75rem] shrink-0 truncate font-mono text-[0.7rem] text-ink-2">{s.name}</span>
            <div className="relative h-2.5 flex-1 bg-frame/15">
              <span
                style={{ left: `${s.left}%`, width: `${s.width}%`, ...vars({ "--i": i }) }}
                className={`ph-grow absolute inset-y-0 origin-left  ${"slow" in s ? "bg-accent" : "bg-ink/70"}`}
              />
              {"slow" in s && (
                <span
                  style={{ left: `${s.left}%`, width: `${s.width}%` }}
                  className="ph-glow pointer-events-none absolute -inset-y-1 ring-2 ring-accent"
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── IaC or It Didn't Happen ─────────────────────────────────────────────────────────────────────
const STEPS = ["pull request", "plan", "apply"];

function Iac() {
  return (
    <div className="flex h-full flex-col justify-center gap-3 px-5">
      <div className=" bg-term px-3.5 py-3 font-mono text-[0.7rem] leading-relaxed text-term-fg ">
        {/* The command is typed: a cover the colour of the terminal slides off it, one step per character. */}
        <p className="relative text-term-muted">
          $ terraform plan
          <span className="ph-type absolute inset-0 bg-term" />
        </p>
        <p style={vars({ "--i": 0 })} className="ph-line text-term-accent">
          + aws_vpc_endpoint.s3
        </p>
        <p style={vars({ "--i": 1 })} className="ph-line text-term-fg">
          Plan: 1 to add, 0 to change, 0 to destroy.
        </p>
      </div>
      <ol className="flex flex-wrap items-center gap-1.5 font-mono text-[0.7rem]">
        {STEPS.map((step, i) => (
          <li key={step} className="flex items-center gap-1.5">
            <span className="relative flex items-center gap-1 border border-frame bg-paper px-2 py-1 text-ink">
              <span style={vars({ "--i": i })} className="ph-lit absolute inset-0 border border-accent bg-paper" />
              <span className="relative">{step}</span>
              {i === STEPS.length - 1 && <Check style={vars({ "--d": "4.1s" })} className="ph-pop relative size-3 text-accent" />}
            </span>
            {i < STEPS.length - 1 && <ChevronRight className="size-3 text-ink-2" />}
          </li>
        ))}
      </ol>
    </div>
  );
}

export const VISUALS: Record<PrincipleId, () => React.JSX.Element> = {
  stateless: Stateless,
  failure: Failure,
  observability: Observability,
  iac: Iac,
};
