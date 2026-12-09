"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ArrowRight, Check, Loader2, RotateCcw, X } from "lucide-react";
import { PIPELINE, TOPOLOGY, TOPOLOGY_ORDER } from "@/data/architecture";
import { cn } from "@/lib/utils";

const NODES = TOPOLOGY_ORDER.map((id) => TOPOLOGY.find((n) => n.id === id)!).filter(Boolean);

/**
 * Follow a request through the merchant platform, one comic panel per hop: what was hard there,
 * what I chose, the number it bought and the Terraform behind it. Tabs, with arrow-key movement.
 */
export function RequestWalkthrough() {
  const [at, setAt] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const node = NODES[at];
  const Icon = node.icon;

  const onKey = (e: KeyboardEvent) => {
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (at + 1) % NODES.length
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (at - 1 + NODES.length) % NODES.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? NODES.length - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    setAt(next);
    tabs.current[next]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label="Hops in the request path" onKeyDown={onKey} className="flex flex-wrap items-center gap-y-2">
        {NODES.map((n, i) => (
          <div key={n.id} className="flex items-center">
            <button
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`hop-${n.id}`}
              aria-selected={i === at}
              aria-controls="hop-panel"
              tabIndex={i === at ? 0 : -1}
              onClick={() => setAt(i)}
              className={cn(
                "min-h-10 border-2 border-frame px-2.5 py-1.5 font-mono text-[0.7rem] font-semibold uppercase tracking-[0.08em] transition-colors",
                i === at
                  ? "bg-ink text-paper shadow-[2px_2px_0_rgb(var(--accent))] dark:bg-accent dark:text-accent-ink dark:shadow-[2px_2px_0_rgb(var(--shade))]"
                  : "bg-paper text-ink-2 hover:text-ink",
              )}
            >
              <span className={i === at ? undefined : "text-accent"}>{String(i + 1).padStart(2, "0")}</span> {n.label}
            </button>
            {i < NODES.length - 1 && <ArrowRight aria-hidden className="mx-1 size-4 shrink-0 text-ink-3" />}
          </div>
        ))}
      </div>

      <div
        id="hop-panel"
        role="tabpanel"
        aria-labelledby={`hop-${node.id}`}
        className="comic-panel mt-5 grid gap-6 rounded-md bg-paper p-5 sm:p-7 lg:grid-cols-[1fr_17rem]"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center border-2 border-frame bg-panel">
              <Icon className="size-5 text-accent" aria-hidden />
            </span>
            <div>
              <p className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-2">{node.subtitle}</p>
              <h3 className="display text-2xl leading-tight">{node.label}</h3>
            </div>
          </div>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Technology">
            {node.tech.map((t) => (
              <li key={t} className="tag text-[0.78rem] text-ink">
                {t}
              </li>
            ))}
            <li className="tag text-[0.78rem] text-ink-2">{node.protocol}</li>
          </ul>
          <dl className="mt-5 space-y-4 text-sm leading-relaxed">
            <div>
              <dt className="font-semibold text-ink">The problem</dt>
              <dd className="mt-1 text-ink-2">{node.challenge}</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">What I chose</dt>
              <dd className="mt-1 text-ink-2">{node.decision}</dd>
            </div>
          </dl>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <p className="border-2 border-frame bg-flood p-4 text-flood-ink">
            <span className="display block text-4xl leading-none">{node.metric.value}</span>
            <span className="mt-1 block font-mono text-[0.7rem] uppercase tracking-[0.12em]">{node.metric.label}</span>
          </p>
          <figure className="min-w-0">
            <figcaption className="mb-1 font-mono text-[0.7rem] text-ink-2">{node.specCode.filename}</figcaption>
            <pre
              tabIndex={0}
              className="max-h-56 overflow-auto rounded-md border-2 border-frame bg-night p-3 font-mono text-[0.72rem] leading-relaxed text-night-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <code>{node.specCode.code}</code>
            </pre>
          </figure>
        </div>
      </div>
      <p className="mt-3 text-xs text-ink-2">
        Hop {at + 1} of {NODES.length}. Use the arrow keys to move along the path.
      </p>
    </div>
  );
}

type StageState = "waiting" | "running" | "done" | "failed" | "skipped";
/** Stage that fails when "break a test" is on: the integration suite. */
const FAIL_AT = PIPELINE.findIndex((s) => s.id === "test");

/**
 * Ship a change through the delivery pipeline: each gate runs in turn (compressed to under a second
 * each). With "break a test" on, the integration suite fails and the deploy never starts, which is
 * the point of the gates.
 */
export function ShipSimulator() {
  const [states, setStates] = useState<StageState[]>(() => PIPELINE.map(() => "waiting"));
  const [breakTest, setBreakTest] = useState(false);
  const [running, setRunning] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const reduce = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ship = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const step = reduce() ? 0 : 650;
    const fail = breakTest ? FAIL_AT : -1;
    setRunning(true);
    setStates(PIPELINE.map(() => "waiting"));
    PIPELINE.forEach((_, i) => {
      if (fail >= 0 && i > fail) return;
      timers.current.push(
        window.setTimeout(() => setStates((s) => s.map((v, j) => (j === i ? "running" : v))), i * step),
        window.setTimeout(
          () => {
            setStates((s) =>
              s.map((v, j) => (j === i ? (i === fail ? "failed" : "done") : j > i && i === fail ? "skipped" : v)),
            );
            if (i === fail || i === PIPELINE.length - 1) setRunning(false);
          },
          i * step + step * 0.85,
        ),
      );
    });
  };

  const failed = states.includes("failed");
  const finished = states[states.length - 1] === "done";

  return (
    <div className="comic-panel overflow-hidden rounded-md bg-term font-mono text-[0.82rem] text-term-fg">
      <div className="flex flex-wrap items-center gap-3 border-b border-term-line bg-term-chrome px-4 py-2.5">
        <span className="text-xs text-term-muted">pipeline: merchant-platform</span>
        <label className="ml-auto inline-flex min-h-10 cursor-pointer items-center gap-2 text-xs text-term-muted">
          <input
            type="checkbox"
            checked={breakTest}
            disabled={running}
            onChange={(e) => setBreakTest(e.target.checked)}
            className="size-4 accent-[rgb(var(--accent))]"
          />
          Break a test
        </label>
        <button
          type="button"
          onClick={ship}
          disabled={running}
          className="inline-flex min-h-10 items-center gap-2 border-2 border-term-accent px-3 text-xs font-semibold uppercase tracking-[0.1em] text-term-accent transition-colors hover:bg-term-accent hover:text-term disabled:opacity-60"
        >
          {states.every((s) => s === "waiting") ? "Ship a change" : <><RotateCcw className="size-3.5" aria-hidden /> Ship again</>}
        </button>
      </div>
      <ol className="space-y-3 p-5">
        {PIPELINE.map((s, i) => {
          const st = states[i];
          return (
            <li key={s.id} className="grid gap-1 sm:grid-cols-[13rem_1fr]">
              <span className="flex items-center gap-2">
                <StageIcon state={st} />
                <span className={cn(st === "waiting" || st === "skipped" ? "text-term-muted" : "")}>{s.label}</span>
                <span className="sr-only">: {st}</span>
              </span>
              <span className={cn("text-term-muted", st === "failed" && "text-[#ff8a80]")}>
                {st === "failed"
                  ? `Failed. ${s.rollback}`
                  : st === "skipped"
                    ? "Never started."
                    : st === "done" || st === "running"
                      ? `${s.tools.join(" · ")} · ${s.duration}${st === "done" ? ` · ${s.gate}` : ""}`
                      : s.subtitle}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="border-t border-term-line px-5 py-3 text-xs" role="status">
        {failed ? (
          <span className="text-[#ff8a80]">Blocked at the integration suite. Production never saw the change.</span>
        ) : finished ? (
          <span className="text-term-accent">Deployed by ArgoCD. Now watching the error budget.</span>
        ) : running ? (
          <span className="text-term-muted">Running…</span>
        ) : (
          <span className="text-term-muted">Press “Ship a change”. Tick “Break a test” to see a gate stop it.</span>
        )}
      </p>
    </div>
  );
}

function StageIcon({ state }: { state: StageState }) {
  if (state === "done") return <Check aria-hidden className="size-4 text-term-accent" />;
  if (state === "failed") return <X aria-hidden className="size-4 text-[#ff8a80]" />;
  if (state === "running") return <Loader2 aria-hidden className="size-4 text-term-accent motion-safe:animate-spin" />;
  return <span aria-hidden className="inline-block size-4 text-center text-term-muted">·</span>;
}
