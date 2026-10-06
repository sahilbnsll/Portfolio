"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Integration, IntegrationCard, type IntegrationNode } from "@/components/ui/integration-card";
import {
  CAT_COLOR,
  CAT_LABEL,
  LUCIDE_ICONS,
  START_ID,
  iconUrlOf,
  infoFor,
  labelOf,
  neighborIds,
  neighborsOf,
  nodeById,
  projectsFor,
  type SkillNode,
} from "@/lib/skill-graph";
import { cn } from "@/lib/utils";

const MAX_TRAIL = 12;

function toTile(n: SkillNode): IntegrationNode {
  const Icon = n.lucide ? LUCIDE_ICONS[n.lucide] : undefined;
  const url = iconUrlOf(n);
  return {
    id: n.id,
    label: labelOf(n),
    color: CAT_COLOR[n.cat],
    photoSrc: n.cat === "hub" ? "/avatar.png" : undefined,
    iconSrc: !Icon && n.cat !== "hub" && url ? url : undefined,
    icon: Icon ? (
      <Icon className="size-full" strokeWidth={2} aria-hidden="true" />
    ) : !url && n.cat !== "hub" ? (
      <span className="text-[1.1em] font-semibold">{labelOf(n).slice(0, 1)}</span>
    ) : undefined,
  };
}

/**
 * Walk the skill graph one step at a time. The node in the middle is where you
 * are; hovering a neighbour previews it, clicking moves there. The text and the
 * case studies always describe the node you are looking at.
 */
export default function SkillNavigator({
  trail,
  onTrailChange,
}: {
  trail: string[];
  onTrailChange: (trail: string[]) => void;
}) {
  const focusId = trail[trail.length - 1] ?? START_ID;
  const focus = (nodeById(focusId) ?? nodeById(START_ID)) as SkillNode;
  const [previewId, setPreviewId] = useState<string | null>(null);

  // Hover intent: wait a beat before previewing, and a longer beat before letting go, so sweeping
  // the pointer across several tiles does not flash the panel between them.
  const intent = useRef<number | undefined>(undefined);
  const preview = useCallback((id: string | null) => {
    window.clearTimeout(intent.current);
    intent.current = window.setTimeout(() => setPreviewId(id), id ? 70 : 160);
  }, []);
  useEffect(() => () => window.clearTimeout(intent.current), []);

  const neighbors = useMemo(() => neighborsOf(focus.id), [focus.id]);
  const links = useMemo(() => {
    const pairs: [string, string][] = [];
    for (let i = 0; i < neighbors.length; i++) {
      const adj = neighborIds(neighbors[i].id);
      for (let j = i + 1; j < neighbors.length; j++) {
        if (adj.has(neighbors[j].id)) pairs.push([neighbors[i].id, neighbors[j].id]);
      }
    }
    return pairs;
  }, [neighbors]);

  const shown = (previewId && nodeById(previewId)) || focus;
  const previewing = shown.id !== focus.id;
  const info = infoFor(shown);
  const cases = projectsFor(shown);
  const connects = useMemo(() => neighborsOf(shown.id, 8), [shown.id]);

  const go = (id: string) => {
    if (id === focus.id) return;
    // If the target is reached through the node being previewed, keep that step in the trail.
    const via = previewing && neighborIds(focus.id).has(shown.id) && id !== shown.id ? [shown.id] : [];
    onTrailChange([...trail, ...via, id].slice(-MAX_TRAIL));
    window.clearTimeout(intent.current);
    setPreviewId(null);
  };

  const crumbs = trail.slice(-4);
  const crumbOffset = trail.length - crumbs.length;

  return (
    <IntegrationCard
      visual={
        <Integration
          focus={toTile(focus)}
          neighbors={neighbors.map(toTile)}
          links={links}
          previewId={previewId}
          onPreview={preview}
          onSelect={go}
        />
      }
    >
      <div className="flex h-full flex-col gap-5">
        {/* Where you are, and a way back */}
        <div className="flex items-center justify-between gap-3">
          <nav aria-label="Path through skills" className="min-w-0">
            <ol className="flex flex-wrap items-center gap-x-0.5 gap-y-1 text-xs text-muted-foreground">
              {crumbOffset > 0 && <li aria-hidden="true">…</li>}
              {crumbs.map((id, k) => {
                const idx = crumbOffset + k;
                const last = idx === trail.length - 1;
                return (
                  <li key={`${id}-${idx}`} className="flex items-center gap-0.5">
                    {(k > 0 || crumbOffset > 0) && <ChevronRight className="size-3 opacity-50" aria-hidden="true" />}
                    <button
                      type="button"
                      disabled={last}
                      onClick={() => onTrailChange(trail.slice(0, idx + 1))}
                      className={cn(
                        "rounded px-1 py-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        last ? "font-medium text-foreground" : "hover:text-foreground",
                      )}
                    >
                      {labelOf(nodeById(id) ?? focus)}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onTrailChange(trail.slice(0, -1))}
              disabled={trail.length <= 1}
              aria-label="Back"
              className="inline-flex size-9 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onTrailChange([START_ID])}
              disabled={trail.length <= 1}
              aria-label="Start over"
              className="inline-flex size-9 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* The node being looked at: follows hover, falls back to the centre node */}
        <div key={shown.id} className="flex flex-col gap-3" style={{ animation: "panel-in 0.18s ease-out both" }}>
          <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <span className="size-2 rounded-full" style={{ background: CAT_COLOR[shown.cat] }} aria-hidden="true" />
            {CAT_LABEL[shown.cat]}
          </p>
          <h3 className="font-serif text-3xl leading-tight tracking-wide text-foreground">{shown.id}</h3>

          {info.level != null && (
            <div className="flex items-center gap-3" aria-label={`Proficiency ${info.level} out of 100`}>
              <div className="h-1 w-28 overflow-hidden rounded-full bg-foreground/10">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${info.level}%`, transition: "width .5s cubic-bezier(0.22,1,0.36,1)" }}
                />
              </div>
              <span className="text-xs tabular-nums text-muted-foreground">{info.level} / 100</span>
            </div>
          )}

          {info.text && <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{info.text}</p>}

          {/* Always takes up its line, so previewing never changes the panel's height */}
          <p
            aria-hidden={!previewing}
            className={cn(
              "text-xs text-emerald-700 transition-opacity duration-200 dark:text-emerald-400",
              previewing ? "opacity-100" : "opacity-0",
            )}
          >
            Select it to move here and see what it connects to.
          </p>
        </div>

        {connects.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-foreground">Connects to</p>
            <ul className="flex flex-wrap gap-1.5">
              {connects.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => go(n.id)}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border/70 bg-background/60 px-2.5 text-xs text-foreground/80 transition-colors hover:border-emerald-500/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="size-1.5 rounded-full" style={{ background: CAT_COLOR[n.cat] }} aria-hidden="true" />
                    {labelOf(n)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2">
          <p className="text-xs font-medium text-foreground">{cases.length ? "Where I used it" : "Case studies"}</p>
          {cases.length > 0 ? (
            <ul className="flex flex-col divide-y divide-border/60 rounded-xl border border-border/60 bg-background/50">
              {cases.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/projects/${p.slug}`}
                    className="group flex items-center justify-between gap-3 px-3.5 py-3 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-foreground">{p.name}</span>
                      {p.metric && <span className="block truncate text-xs text-muted-foreground">{p.metric}</span>}
                    </span>
                    <ChevronRight
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No dedicated case study for this one yet.{" "}
              <Link href="/projects" className="font-medium text-foreground underline-offset-4 hover:underline">
                Browse all projects
              </Link>
              .
            </p>
          )}
        </div>
      </div>
    </IntegrationCard>
  );
}
