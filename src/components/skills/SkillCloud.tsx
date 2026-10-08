"use client";

import { useState, type CSSProperties } from "react";
import { PlusIcon } from "lucide-react";
import { DialogClose } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { SkillTile } from "@/components/skills/SkillTile";
import { fillerCount, hasJunction } from "@/lib/logo-grid";
import { nodeForSkill, requestSkillExplore } from "@/lib/skill-explore";
import { cn } from "@/lib/utils";

export type Skill = { name: string; level?: number; description: string };

/**
 * The inside of a skills dialog, adapted from a "logo cloud" reference: the area's tools as a bordered
 * grid of cells with a "+" where four cells meet, instead of a list. A cell is a button: selecting it
 * shows that skill's level, description and (when it is in the skill-dependency graph) a Trace button
 * in a panel above the grid, so the change is visible without scrolling however many skills there are.
 * The first, strongest skill is selected when the dialog opens.
 *
 * The grid is two columns on a phone and three from `sm`; empty cells finish the last row so every
 * "+" has four cells around it (`lib/logo-grid.ts`). The shown junctions and fillers differ per
 * breakpoint, so each is rendered for both and switched with CSS.
 */
export function SkillCloud({ skills, color }: { skills: Skill[]; color: string }) {
  const [selected, setSelected] = useState(0);
  const skill = skills[Math.min(selected, skills.length - 1)];
  const node = nodeForSkill(skill.name);
  const n = skills.length;
  const fillers2 = fillerCount(n, 2);
  const fillers3 = fillerCount(n, 3);
  const maxFillers = Math.max(fillers2, fillers3);

  const plus = (i: number) => (
    <>
      {hasJunction(i, n, 2) && (
        <PlusIcon aria-hidden="true" strokeWidth={1} className="pointer-events-none absolute -bottom-[11px] -right-[11px] z-10 size-5 text-muted-foreground/70 sm:hidden" />
      )}
      {hasJunction(i, n, 3) && (
        <PlusIcon aria-hidden="true" strokeWidth={1} className="pointer-events-none absolute -bottom-[11px] -right-[11px] z-10 hidden size-5 text-muted-foreground/70 sm:block" />
      )}
    </>
  );

  return (
    <div style={{ "--skill-color": color } as CSSProperties}>
      {/* The selected skill. A polite live region, so choosing a cell is announced. */}
      <div aria-live="polite" className="mx-6 mb-4 mt-1 flex items-start gap-4 rounded-xl border border-border bg-secondary/40 p-4">
        <SkillTile name={skill.name} color={color} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-small font-semibold text-foreground">{skill.name}</h3>
            {skill.level != null && <span className="font-mono text-micro tabular-nums text-muted-foreground">{skill.level}%</span>}
          </div>
          {skill.level != null && (
            <div
              role="meter"
              aria-label={`${skill.name} proficiency`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={skill.level}
              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full rounded-full" style={{ width: `${skill.level}%`, backgroundColor: color }} />
            </div>
          )}
          <p className={cn("text-caption leading-snug text-muted-foreground", skill.level != null && "mt-2")}>{skill.description}</p>
        </div>
        {node && (
          <DialogClose asChild>
            <button
              type="button"
              aria-label={`Trace ${skill.name} in the skill graph`}
              onClick={() => requestSkillExplore(node.id)}
              className="touch-target inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-micro font-semibold text-muted-foreground transition-colors duration-quick ease-enter hover:border-input hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Icon name="hub" size={14} />
              <span className="hidden sm:inline">Trace</span>
            </button>
          </DialogClose>
        )}
      </div>

      <ul aria-label="Skills" className="mx-6 mb-5 grid grid-cols-2 border-l border-t border-border sm:grid-cols-3">
        {skills.map((s, i) => {
          const active = i === selected;
          return (
            <li key={s.name} className="relative">
              <button
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(i)}
                className={cn(
                  "group/cell relative flex h-full min-h-[6.75rem] w-full flex-col items-center justify-center gap-2 border-b border-r border-border px-3 py-3 text-center outline-none transition-colors duration-quick ease-enter focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  active
                    ? "bg-[color-mix(in_srgb,var(--skill-color)_10%,hsl(var(--card)))]"
                    : "bg-card hover:bg-secondary/70",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("absolute inset-x-0 top-0 h-0.5 transition-opacity duration-quick", active ? "opacity-100" : "opacity-0")}
                  style={{ backgroundColor: color }}
                />
                <SkillTile name={s.name} color={color} size="md" className="transition-transform duration-standard ease-enter motion-safe:[@media(hover:hover)]:group-hover/cell:-translate-y-0.5" />
                <span className="text-caption font-semibold leading-tight text-foreground">{s.name}</span>
                {s.level != null && <span className="font-mono text-micro tabular-nums text-muted-foreground">{s.level}%</span>}
              </button>
              {plus(i)}
            </li>
          );
        })}
        {Array.from({ length: maxFillers }, (_, j) => (
          <li
            key={`filler-${j}`}
            aria-hidden="true"
            className={cn(
              "relative min-h-[6.75rem] border-b border-r border-border bg-secondary/40",
              j < fillers2 ? "block" : "hidden",
              j < fillers3 ? "sm:block" : "sm:hidden",
            )}
          >
            {plus(n + j)}
          </li>
        ))}
      </ul>
    </div>
  );
}
