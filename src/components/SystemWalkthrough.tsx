"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import dynamic from "next/dynamic";
import type { LucideIcon } from "lucide-react";
import { PIPELINE, TOPOLOGY, TOPOLOGY_ORDER } from "@/data/architecture";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import {
  CollapsibleChevron,
  CollapsiblePanel,
} from "@/components/ui/collapsible";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import { useGL, useWantGLNear } from "@/components/three/gl-store";

// The 3D model of the same tour. Loaded only where WebGL is on; elsewhere the 2D walkthrough
// below is the whole section.
const ArchitectureScene = dynamic(
  () => import("@/components/three/scenes/ArchitectureScene"),
  { ssr: false },
);

type Mode = "request" | "delivery";

/** One stop on a walkthrough, whichever tour it belongs to. */
type Step = {
  id: string;
  label: string;
  caption: string;
  icon: LucideIcon;
  points: { title: string; text: string }[];
  stat: { value: string; label: string };
  tech: string[];
  code?: { filename: string; code: string };
};

const REQUEST: Step[] = TOPOLOGY_ORDER.map(
  (id) => TOPOLOGY.find((n) => n.id === id)!,
).map((n) => ({
  id: n.id,
  label: n.label,
  caption: `${n.subtitle} · ${n.protocol}`,
  icon: n.icon,
  points: [
    { title: "The problem", text: n.challenge },
    { title: "What I built", text: n.decision },
  ],
  stat: n.metric,
  tech: n.tech,
  code: n.specCode,
}));

const DELIVERY: Step[] = PIPELINE.map((s) => ({
  id: s.id,
  label: s.label.replace(/^\d+\.\s*/, ""),
  caption: s.subtitle,
  icon: s.icon,
  points: [
    { title: "Gate", text: s.gate },
    { title: "How it runs", text: s.execution },
    { title: "If it fails", text: s.rollback },
  ],
  stat: { value: s.duration, label: "Stage time" },
  tech: s.tools,
}));

const TOURS: Record<Mode, { steps: Step[]; start: number; summary: string }> = {
  request: {
    steps: REQUEST,
    start: 0,
    summary:
      "Follow one merchant request from the edge to the metrics that watch it.",
  },
  delivery: {
    steps: DELIVERY,
    start: 0,
    summary:
      "Follow one change from pull request to production, and what stops a bad one.",
  },
};

/** Reactive Resume's ghost icon button. */
/**
 * "Cloud architecture & systems", as a step-through walkthrough: pick a tour, then move along
 * the rail (click a stop, the arrows, or ← → keys). One stop is explained at a time: the problem,
 * what was built, the result, and the config behind it on request.
 */
export default function SystemWalkthrough() {
  const [mode, setMode] = useState<Mode>("request");
  const [index, setIndex] = useState(0);
  const [showCode, setShowCode] = useState(false);
  const railRef = useRef<HTMLOListElement>(null);
  const mounted = useRef(false);
  const gl = useGL();
  const wantGL = useWantGLNear<HTMLDivElement>();
  const show3D = gl.ready && gl.tier !== "off";

  // On narrow screens the rail scrolls sideways: keep the current stop in view. Scrolls only
  // the rail itself (never the page), and not on first render.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const rail = railRef.current;
    const scroller = rail?.parentElement;
    const item = rail?.children[index + 2] as HTMLElement | undefined; // after the two line spans
    if (!scroller || !item || scroller.scrollWidth <= scroller.clientWidth)
      return;
    const box = scroller.getBoundingClientRect();
    const it = item.getBoundingClientRect();
    const delta = it.left - box.left - (box.width - it.width) / 2;
    scroller.scrollBy({ left: delta, behavior: "smooth" });
  }, [index, mode]);

  const tour = TOURS[mode];
  const steps = tour.steps;
  const step = steps[index];
  const last = steps.length - 1;

  const clamp = (i: number) => Math.max(0, Math.min(last, i));
  const goTo = (i: number) => {
    setIndex(clamp(i));
    setShowCode(false);
  };
  // Relative moves read the latest index, so quick repeated presses never skip or stall.
  const move = (delta: number) => {
    setIndex((i) => clamp(i + delta));
    setShowCode(false);
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setIndex(TOURS[m].start);
    setShowCode(false);
  };

  const onRailKey = (e: KeyboardEvent<HTMLOListElement>) => {
    const next =
      e.key === "ArrowRight"
        ? index + 1
        : e.key === "ArrowLeft"
          ? index - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next == null) return;
    e.preventDefault();
    goTo(next);
    (
      e.currentTarget.querySelectorAll("button")[
        Math.max(0, Math.min(last, next))
      ] as HTMLButtonElement | undefined
    )?.focus();
  };

  const StepIcon = step.icon;

  return (
    <div ref={wantGL} className="overflow-hidden rounded-xl border border-border bg-card shadow-e1">
      {/* Tour picker and position */}
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <SegmentedControl
          value={mode}
          onChange={switchMode}
          label="Walkthrough"
          idBase="walkthrough"
          options={[
            {
              value: "request",
              label: "Request path",
              icon: <Icon name="hub" size={16} />,
            },
            {
              value: "delivery",
              label: "Delivery pipeline",
              icon: <Icon name="sync" size={16} />,
            },
          ]}
        />
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <p className="text-xs tabular-nums text-ink-3" aria-live="polite">
            Step {index + 1} of {steps.length}
          </p>
          <div className="flex items-center gap-0.5">
            <IconButton
              label="Previous step"
              icon="chevron_left"
              iconSize={20}
              onClick={() => move(-1)}
              disabled={index === 0}
            />
            <IconButton
              label="Next step"
              icon="chevron_right"
              iconSize={20}
              onClick={() => move(1)}
              disabled={index === last}
            />
          </div>
        </div>
      </div>

      <div
        role="tabpanel"
        id={`walkthrough-panel-${mode}`}
        aria-labelledby={`walkthrough-tab-${mode}`}
        className="flex flex-col gap-5 p-4 sm:p-5"
      >
        <p className="text-sm text-muted-foreground">{tour.summary}</p>

        {show3D && (
          <div className="relative h-[240px] overflow-hidden rounded-lg border border-border bg-gradient-to-b from-popover to-card sm:h-[300px]">
            <ArchitectureScene
              mode={mode}
              active={index}
              onSelect={goTo}
              stops={steps.map((s) => ({ label: s.label, caption: s.caption }))}
            />
            <p className="pointer-events-none absolute bottom-2.5 left-3 text-micro text-ink-3">
              <span className="hidden [@media(pointer:fine)]:inline">
                Drag to turn · click a stop to open it
              </span>
              <span className="[@media(pointer:fine)]:hidden">
                Tap a stop to open it
              </span>
            </p>
          </div>
        )}

        {/* The rail: every stop in order; the line fills up to where you are */}
        <div className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:thin] sm:-mx-5 sm:px-5">
          <ol
            ref={railRef}
            aria-label={
              mode === "request" ? "Request path stops" : "Pipeline stages"
            }
            onKeyDown={onRailKey}
            className="relative grid min-w-[36rem]"
            style={{
              gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
            }}
          >
            {/* Track and progress, through the centres of the first and last dots */}
            <span
              aria-hidden="true"
              className="absolute top-[15px] h-px bg-border"
              style={{
                left: `${50 / steps.length}%`,
                right: `${50 / steps.length}%`,
              }}
            />
            <span
              aria-hidden="true"
              className="absolute top-[15px] h-px origin-left bg-primary transition-transform duration-emphasized ease-enter"
              style={{
                left: `${50 / steps.length}%`,
                right: `${50 / steps.length}%`,
                transform: `scaleX(${last ? index / last : 0})`,
              }}
            />
            {steps.map((s, i) => {
              const active = i === index;
              const done = i < index;
              const SIcon = s.icon;
              return (
                <li key={s.id} className="relative flex justify-center">
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={active ? "step" : undefined}
                    tabIndex={active ? 0 : -1}
                    className="group flex w-full flex-col items-center gap-2 rounded-md px-1 pb-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      className={cn(
                        "relative z-10 grid size-[31px] place-items-center rounded-full border transition-[background-color,border-color,color,box-shadow] duration-standard ease-enter",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-e2"
                          : done
                            ? "border-primary/40 bg-accent-soft text-accent-text"
                            : "border-border bg-popover text-muted-foreground group-hover:border-input group-hover:text-foreground",
                      )}
                    >
                      <SIcon
                        className="size-[15px]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>
                    <span
                      className={cn(
                        "line-clamp-2 text-center text-xs leading-tight transition-colors duration-quick",
                        active
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground group-hover:text-foreground",
                      )}
                    >
                      {s.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* The stop you are on */}
        <article
          key={`${mode}-${step.id}`}
          className="rounded-lg border border-border bg-popover p-4 sm:p-5"
          style={{ animation: "fade-in-soft var(--d2) var(--ease) both" }}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-accent-soft text-accent-text">
                <StepIcon
                  className="size-5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0">
                <h3 className="font-serif text-2xl leading-none tracking-[-0.02em] text-foreground">
                  {step.label}
                </h3>
                <p className="mt-1.5 text-xs text-ink-3">{step.caption}</p>
              </div>
            </div>
            <div className="shrink-0 sm:text-right">
              <p className="font-serif text-3xl leading-none tracking-[-0.02em] text-accent-text">
                {step.stat.value}
              </p>
              <p className="mt-1 text-xs text-ink-3">{step.stat.label}</p>
            </div>
          </div>

          <div
            className={cn(
              "mt-5 grid gap-x-6 gap-y-4",
              step.points.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2",
            )}
          >
            {step.points.map((p) => (
              <div key={p.title}>
                <p className="text-xs font-semibold text-foreground">
                  {p.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {p.text}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <ul className="flex flex-wrap gap-1.5" aria-label="Technology">
              {step.tech.map((t) => (
                <li
                  key={t}
                  className="inline-flex h-6 items-center rounded-full bg-secondary px-2.5 text-xs font-medium text-muted-foreground"
                >
                  {t}
                </li>
              ))}
            </ul>
            {step.code && (
              <button
                type="button"
                aria-expanded={showCode}
                aria-controls="walkthrough-code"
                onClick={() => setShowCode((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-foreground transition-[background-color,transform] duration-quick ease-enter hover:bg-hover active:scale-[0.97]"
              >
                <Icon name="code" size={16} />
                {showCode ? "Hide config" : "View config"}
                <CollapsibleChevron open={showCode} size={16} />
              </button>
            )}
          </div>

          {step.code && (
            <CollapsiblePanel open={showCode} id="walkthrough-code">
              <div className="mt-3 overflow-hidden rounded-lg border border-border bg-secondary">
                <p className="border-b border-border px-3 py-1.5 font-mono text-micro text-ink-3">
                  {step.code.filename}
                </p>
                <pre
                  tabIndex={0}
                  role="region"
                  aria-label={`${step.code.filename} configuration`}
                  className="overflow-x-auto px-3 py-3 font-mono text-xs leading-relaxed text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  <code>{step.code.code}</code>
                </pre>
              </div>
            </CollapsiblePanel>
          )}
        </article>
      </div>
    </div>
  );
}
