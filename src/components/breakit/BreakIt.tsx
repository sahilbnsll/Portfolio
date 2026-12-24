"use client";

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Bug, Database, Pause, Play, RotateCcw, ServerOff, Users, Waves } from "lucide-react";
import { DeploymentPipeline, type Stage, type StageStatus } from "@/components/ui/deployment-pipeline";
import {
  BUDGET_S,
  MAX_CONNECTIONS,
  NETS,
  rollBack,
  setFlood,
  setNet,
  setZone,
  settled,
  ship,
  start,
  step,
  type Deploy,
  type NetId,
  type Sim,
  type Zone,
} from "@/lib/breakit";
import { countOnce } from "@/lib/count";
import { cn } from "@/lib/utils";

const TICK_MS = 550;
type Do =
  | { do: "step" }
  | { do: "reset" }
  | { do: "zone"; zone: Zone }
  | { do: "flood" }
  | { do: "net"; id: NetId }
  | { do: "ship"; version: Deploy["version"] }
  | { do: "rollback" };

function reduce(s: Sim, a: Do): Sim {
  if (a.do === "step") return step(s);
  if (a.do === "reset") return start(s.nets);
  if (a.do === "zone") return setZone(s, a.zone, !s.zones[a.zone]);
  if (a.do === "flood") return setFlood(s, !s.flood);
  if (a.do === "net") return setNet(s, a.id, !s.nets[a.id]);
  if (a.do === "ship") return ship(s, a.version);
  return rollBack(s);
}

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const percent = (n: number) => (n === 0 ? "0%" : n < 0.01 ? "under 1%" : `${Math.round(n * 100)}%`);

/** The deploy as pipeline stages. */
function stagesOf(d: Deploy): Stage[] {
  const at = d.phase === "stopped" ? (d.stoppedIn ?? "canary") : d.phase;
  const stopped = d.phase === "stopped";
  const canary: StageStatus =
    at === "build" ? (stopped ? "cancelled" : "queued") : at === "canary" ? (stopped ? "failed" : "running") : d.canaried ? "passed" : "skipped";
  const rollout: StageStatus =
    at === "build" || at === "canary" ? (stopped ? "cancelled" : "queued") : stopped ? "failed" : at === "live" ? "passed" : "running";
  return [
    {
      id: "build",
      name: "Build and test",
      status: at === "build" ? (stopped ? "cancelled" : "running") : "passed",
      logs:
        d.version === "bad"
          ? ["$ npm test", "All tests passed. None of them cover this bug."]
          : ["$ npm test", "All tests passed, with one more for the bug."],
    },
    {
      id: "canary",
      name: "Canary, 10% of traffic",
      status: canary,
      logs: canary === "failed" ? ["1 in 3 canary requests failed. Limit: 1 in 100.", "Rolled back by itself."] : undefined,
    },
    {
      id: "rollout",
      name: "Everyone",
      status: rollout,
      logs: stopped && rollout === "failed" ? ["1 in 3 requests failed for everyone on this version.", "Rolled back by hand."] : undefined,
    },
  ];
}

/** A platform to break: the model is lib/breakit.ts; this draws it and gives it buttons. */
export default function BreakIt() {
  const [s, dispatch] = useReducer(reduce, undefined, () => start());
  const act = (a: Do) => {
    countOnce("break-it");
    dispatch(a);
  };
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(true);
  const still = settled(s);

  useEffect(() => {
    const io = new IntersectionObserver((all) => setSeen(all[all.length - 1].isIntersecting));
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);
  // the clock runs only while something is happening and someone can see it
  useEffect(() => {
    if (paused || !seen || still) return;
    const id = setInterval(() => !document.hidden && dispatch({ do: "step" }), TICK_MS);
    return () => clearInterval(id);
  }, [paused, seen, still]);

  const deploying = s.deploy && s.deploy.phase !== "live" && s.deploy.phase !== "stopped";
  const buggy = s.deploy?.version === "bad" && (s.deploy.phase === "live" || s.deploy.phase === "rollout");
  const hurt = s.now.errors >= 0.005;
  const used = s.lost / BUDGET_S;
  const log = useMemo(() => [...s.log].reverse(), [s.log]);

  return (
    <div ref={root}>
      <div role="group" aria-label="Break something" className="flex flex-wrap gap-3">
        {(["a", "b"] as const).map((z) => (
          <button
            key={z}
            type="button"
            aria-pressed={!s.zones[z]}
            onClick={() => act({ do: "zone", zone: z })}
            className={s.zones[z] ? "btn-primary" : "btn-ghost"}
          >
            <ServerOff aria-hidden className="size-4" /> {s.zones[z] ? `Take down zone ${z.toUpperCase()}` : `Bring back zone ${z.toUpperCase()}`}
          </button>
        ))}
        <button type="button" aria-pressed={s.flood} onClick={() => act({ do: "flood" })} className={s.flood ? "btn-ghost" : "btn-primary"}>
          <Waves aria-hidden className="size-4" /> {s.flood ? "Calm the traffic" : "Flood it with traffic"}
        </button>
        {buggy ? (
          <button type="button" onClick={() => act({ do: "rollback" })} className="btn-accent">
            <RotateCcw aria-hidden className="size-4" /> Roll back
          </button>
        ) : (
          <button
            type="button"
            disabled={Boolean(deploying)}
            onClick={() => act({ do: "ship", version: "bad" })}
            className="btn-primary disabled:pointer-events-none disabled:opacity-50"
          >
            <Bug aria-hidden className="size-4" /> Ship a bad version
          </button>
        )}
      </div>

      <div className="manga-sheet mt-6 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="manga-cell min-w-0 p-4 sm:p-7">
          <Diagram s={s} />
        </div>
        <div className={cn("manga-cell flex min-w-0 flex-col p-5 transition-colors duration-300 sm:p-7", hurt && "!bg-flood text-flood-ink")}>
          <p className="text-sm font-semibold">Requests failing now</p>
          <p className="display mt-3 text-6xl tabular-nums sm:text-7xl">{percent(s.now.errors)}</p>
          <Spark points={s.history} hurt={hurt} />
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
            <Fact name="Requests a second" value={s.now.rps.toLocaleString("en-US")} />
            <Fact
              name="Typical wait"
              value={s.now.errors > 0.98 ? "timing out" : s.now.ms < 1000 ? `${s.now.ms} ms` : `${(s.now.ms / 1000).toFixed(1)} s`}
            />
            <Fact name="Orders waiting" value={s.waiting.toLocaleString("en-US")} />
            <Fact
              name="Month's error budget used"
              value={used === 0 ? "none" : used < 0.01 ? "under 1%" : `${Math.round(used * 100).toLocaleString("en-US")}%`}
            />
          </dl>
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-6">
            <button
              type="button"
              onClick={() => setPaused(!paused)}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border-2 border-current px-3 text-sm font-semibold"
            >
              {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />} {paused ? "Continue" : "Pause"}
            </button>
            <button
              type="button"
              onClick={() => act({ do: "reset" })}
              className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold underline underline-offset-4"
            >
              Start over
            </button>
            <span className="ml-auto font-mono text-sm tabular-nums">{clock(s.t)}</span>
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <section aria-labelledby="breakit-nets">
          <h2 id="breakit-nets" className="display text-3xl">
            Take away a safety net
          </h2>
          <p className="mt-2 text-ink-2">Then break the same thing again.</p>
          <ul className="mt-5 border-t-2 border-frame">
            {NETS.map((n) => (
              <li key={n.id} className="border-b-2 border-frame/15">
                <label className="flex min-h-14 cursor-pointer items-center gap-4 py-2.5">
                  <input type="checkbox" checked={s.nets[n.id]} onChange={() => act({ do: "net", id: n.id })} className="shrink-0" />
                  <span>
                    <span className="block font-semibold">{n.name}</span>
                    <span className="block text-sm text-ink-2">{n.about}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="breakit-log" className="min-w-0">
          <h2 id="breakit-log" className="display text-3xl">
            What happened
          </h2>
          {s.deploy && (
            <div className="mt-5 border-2 border-frame p-5">
              <DeploymentPipeline stages={stagesOf(s.deploy)} onRetry={() => act({ do: "ship", version: "good" })} label="The deploy" />
            </div>
          )}
          <div role="log" aria-label="Events" tabIndex={0} className="mt-5 h-80 overflow-y-auto border-2 border-frame bg-paper px-4 py-2">
            <ol>
              {log.map((l, i) => (
                <li key={s.log.length - i} className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-2 py-1.5 leading-snug">
                  <span className="font-mono text-sm tabular-nums text-ink-2">{clock(l.t)}</span>
                  <span className={l.bad ? "font-semibold text-accent" : ""}>{l.text}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}

function Fact({ name, value }: { name: string; value: string }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd className="font-mono text-lg font-bold tabular-nums">{value}</dd>
    </div>
  );
}

function Spark({ points, hurt }: { points: Sim["history"]; hurt: boolean }) {
  const end = points[points.length - 1].t;
  const from = Math.min(points[0].t, end - 180);
  const line = points.map((p) => `${(((p.t - from) / (end - from)) * 100).toFixed(2)},${(98 - p.errors * 96).toFixed(2)}`);
  const x0 = line[0].split(",")[0];
  return (
    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-3 h-16 w-full border-b-2 border-current">
      <polygon points={`${x0},100 ${line.join(" ")} 100,100`} className={hurt ? "fill-flood-ink/25" : "fill-ink/10"} />
      <polyline
        points={line.join(" ")}
        fill="none"
        vectorEffect="non-scaling-stroke"
        strokeWidth="2.5"
        strokeLinejoin="round"
        stroke="currentColor"
      />
    </svg>
  );
}

/** Traffic on top, the two zones under it, the database across the bottom. */
function Diagram({ s }: { s: Sim }) {
  const wire = "mx-auto h-6 w-[3px] sm:h-8";
  return (
    <div>
      <div className="mx-auto flex w-fit items-center gap-3 rounded-full border-2 border-frame bg-paper px-4 py-2 font-semibold">
        <Users aria-hidden className="size-5" /> Merchants
        {s.flood && <span className="font-bold text-accent">×5</span>}
      </div>
      <div aria-hidden className={cn(wire, s.flood ? "w-[9px] bg-accent" : "bg-frame")} />
      <p className="mx-auto w-full max-w-md border-2 border-frame bg-panel px-4 py-2.5 text-center font-semibold">Load balancer</p>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        {(["a", "b"] as const).map((z) => (
          <div key={z} className="min-w-0">
            <div aria-hidden className={cn(wire, s.zones[z] ? "bg-frame" : "bg-frame/20")} />
            <ZoneBox s={s} z={z} />
          </div>
        ))}
      </div>
      <p className="mt-5 text-sm leading-relaxed text-ink-2">
        {s.nets.pooler ? "The pooler" : "Without a pooler, every pod"} {s.nets.pooler ? "holds" : "opens its own connections:"}{" "}
        <span className={cn("font-mono font-semibold tabular-nums", s.now.dbFull ? "text-accent" : "text-ink")}>
          {s.now.connections} of {MAX_CONNECTIONS}
        </span>{" "}
        {s.nets.pooler ? "database connections" : "in use"}.
      </p>
    </div>
  );
}

function ZoneBox({ s, z }: { s: Sim; z: Zone }) {
  const up = s.zones[z];
  const coming = s.starting.filter((p) => p.zone === z).reduce((t, p) => t + p.n, 0);
  const here = s.db.zone === z;
  const db = here
    ? s.db.up
      ? "Database"
      : up
        ? "Database, restarting"
        : "Database, down"
    : s.nets.standby
      ? up
        ? !s.db.up && s.db.back !== null
          ? "Standby, taking over"
          : "Standby"
        : "Standby, down"
      : null;
  return (
    <div
      className={cn(
        "relative border-[3px] p-3 transition-colors duration-300 sm:p-4",
        up ? "border-frame bg-paper" : "border-frame bg-night text-night-ink",
      )}
    >
      <p className="flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="display text-xl">Zone {z.toUpperCase()}</span>
        <span className="text-sm tabular-nums">
          {up ? `${s.pods[z]} pods` : "down"}
          {coming > 0 && ` +${coming}`}
        </span>
      </p>
      <div aria-hidden className="mt-3 flex h-[4.75rem] flex-wrap content-start gap-1 overflow-hidden sm:gap-1.5">
        {up &&
          Array.from({ length: s.pods[z] + coming }, (_, i) => (
            <span
              key={i}
              className={cn(
                "size-3 border-2 border-frame sm:size-3.5",
                i >= s.pods[z]
                  ? "border-dashed"
                  : s.deploy && i < Math.round(s.pods[z] * s.deploy.share)
                    ? s.deploy.version === "bad"
                      ? "bg-accent"
                      : "bg-flood"
                    : "bg-ink",
              )}
            />
          ))}
        {!up && <span className="sfx m-auto -rotate-6 text-4xl text-flood sm:text-5xl">Zap!</span>}
      </div>
      <p
        className={cn(
          "mt-3 flex min-h-11 items-center gap-2 border-2 px-2 text-sm leading-tight",
          db ? "border-current" : "border-dashed",
          here && s.db.up && up && "bg-ink text-paper",
          here && !s.db.up && "font-semibold",
        )}
      >
        {db ? (
          <>
            <Database aria-hidden className="size-4 shrink-0" /> {db}
          </>
        ) : (
          "No copy here"
        )}
      </p>
    </div>
  );
}
