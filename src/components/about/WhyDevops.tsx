import type { ReactNode } from "react";
import { Check, Cpu, GitPullRequest } from "lucide-react";
import PlayOnce from "@/components/about/PlayOnce";
import { areaPath, linePath, series } from "@/lib/sparkline";
import { cn } from "@/lib/utils";
import "./principles.css";

const LOOP = series(36, 21, 0.92, 0.12, 0.07);
const TRAFFIC = series(64, 11, 0.18, 0.82, 0.2);

/** A gauge that is all but full. */
function Uptime() {
  return (
    <span className="relative mx-auto grid size-36 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90" fill="none">
        <circle cx="60" cy="60" r="50" strokeWidth="13" className="stroke-frame" />
        <circle cx="60" cy="60" r="50" strokeWidth="8" className="stroke-paper" />
        <circle cx="60" cy="60" r="50" pathLength="100" strokeWidth="8" strokeDasharray="99.2 100" className="stroke-accent" />
      </svg>
      <span className="text-center">
        <span className="display block text-3xl leading-none">99.99%</span>
        <span className="text-xs text-ink-2">uptime</span>
      </span>
    </span>
  );
}

/** Thirty days where nothing happened: boring on purpose. */
function Quiet() {
  return (
    <span className="mx-auto block w-full max-w-xs">
      <span className="flex h-14 items-end justify-between gap-1">
        {Array.from({ length: 30 }, (_, i) => (
          <span key={i} style={{ "--i": i * 0.4 } as React.CSSProperties} className="ph-bar h-full flex-1 border border-frame bg-accent" />
        ))}
      </span>
      <span className="mt-2.5 flex justify-between text-xs text-ink-2">
        <span>30 days ago</span>
        <span>nothing to report</span>
      </span>
    </span>
  );
}

function Curve({ values, w, h, from, to }: { values: number[]; w: number; h: number; from: string; to: string }) {
  return (
    <span className="mx-auto block w-full max-w-md">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="block h-24 w-full border-b-2 border-l-2 border-frame" fill="none">
        <path d={areaPath(values, w, h, 3)} className="fill-accent/25" />
        <path d={linePath(values, w, h, 3)} className="stroke-ink" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="mt-2 flex justify-between text-xs text-ink-2">
        <span>{from}</span>
        <span>{to}</span>
      </span>
    </span>
  );
}

const STEPS = [
  ["Commit", GitPullRequest, "bg-paper"],
  ["Tests and security gate", Cpu, "bg-paper"],
  ["Rollout, no downtime", Check, "bg-accent text-accent-ink"],
] as const;

function Pipeline() {
  return (
    <span className="mx-auto grid w-full max-w-md grid-cols-3">
      {STEPS.map(([label, Icon, tone], i) => (
        <span key={label} className="relative flex flex-col items-center gap-2.5 text-center">
          {i > 0 && <span className="absolute left-[calc(-50%+1.75rem)] right-[calc(50%+1.75rem)] top-6 h-[3px] bg-frame" />}
          <span style={{ "--d": `${i * 0.35}s` } as React.CSSProperties} className={cn("ph-pop relative grid size-12 place-items-center rounded-full border-2 border-frame shadow-[2px_2px_0_rgb(var(--shade))]", tone)}>
            <Icon className="size-5" />
          </span>
          <span className="max-w-28 text-xs leading-tight text-ink-2">{label}</span>
        </span>
      ))}
    </span>
  );
}

function Cell({ title, picture, className, children }: { title: string; picture: ReactNode; className: string; children: ReactNode }) {
  return (
    <li className={cn("manga-cell flex flex-col", className)}>
      <PlayOnce className="relative h-52 border-b-2 border-frame bg-panel px-6">
        <span className="screentone absolute inset-0 -mx-6" />
        <span className="relative flex h-full items-center">{picture}</span>
      </PlayOnce>
      <div className="p-6 sm:p-7">
        <h3 className="display text-2xl leading-tight">{title}</h3>
        <p className="mt-3 leading-relaxed text-ink-2">{children}</p>
      </div>
    </li>
  );
}

/** Why this work and not another kind, in five panels with a picture each. */
export default function WhyDevops() {
  return (
    <section id="why" aria-labelledby="why-title" className="container-page pb-20">
      <h2 id="why-title" className="display mb-10 text-[clamp(2.2rem,5vw,4rem)]">
        Why <span className="italic text-accent">DevOps?</span>
      </h2>
      <ul className="manga-sheet sm:grid-cols-6">
        <Cell title="Deploys without the friction" picture={<Uptime />} className="sm:col-span-3 lg:col-span-2">
          I fell in love with it when I saw that deployments were the hidden bottleneck. Teams wrote the code, but getting it to production safely was
          where the real problem lived. I&apos;ve been removing that friction since.
        </Cell>
        <Cell title="Infrastructure should be boring" picture={<Quiet />} className="sm:col-span-3 lg:col-span-2">
          Boring as in it just works. No surprises at 3am, no fixing things by hand, and reliability designed in from the start.
        </Cell>
        <Cell title="Short loops" picture={<Curve values={LOOP} w={220} h={72} from="first commit" to="minutes to feedback" />} className="sm:col-span-6 lg:col-span-2">
          Fast feedback, automated canaries and builds you can reproduce. The telemetry should tell you what&apos;s happening before it becomes a problem.
        </Cell>
        <Cell title="Problems with scale" picture={<Curve values={TRAFFIC} w={240} h={84} from="quiet Monday" to="sale day" />} className="sm:col-span-3">
          I like infrastructure that can be rebuilt, watched and paid for without wincing, and the problems that only show up when a lot of people arrive at once.
        </Cell>
        <Cell title="Teams that ask why" picture={<Pipeline />} className="sm:col-span-3">
          I value people who care about how things run and will question &ldquo;the way we&apos;ve always done it&rdquo;. The best pipelines are ones
          everyone can read, trust and own.
        </Cell>
      </ul>
    </section>
  );
}
