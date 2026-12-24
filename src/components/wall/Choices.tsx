"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import type { Part } from "@/lib/wall-art";
import { Parts } from "./Drawing";

/** A named row of tiles, one pressed at a time. The name of the pressed one sits beside the title. */
export function Choices({
  title,
  names,
  value,
  onPick,
  view,
  wide,
  disabled,
}: {
  title: string;
  names: readonly string[];
  value: number;
  onPick: (i: number) => void;
  view: (i: number) => React.ReactNode;
  /** Tiles shaped like the panel, for papers and backdrops. */
  wide?: boolean;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="text-sm font-semibold">
        {title} <span className="font-normal text-ink-2">{names[value]}</span>
      </legend>
      <div className={cn("mt-2 grid gap-1.5", wide ? "grid-cols-[repeat(auto-fill,minmax(3.4rem,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))]")}>
        {names.map((name, i) => (
          <button
            key={name}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={value === i}
            onClick={() => onPick(i)}
            className={cn(
              "press grid place-items-center overflow-hidden rounded-md border-2 border-frame bg-[#fffdf8] text-[#15171a] disabled:opacity-50",
              wide ? "aspect-[4/3]" : "h-10",
              value === i && "outline outline-[3px] outline-offset-1 outline-accent",
            )}
          >
            {view(i)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** A small picture for a tile. */
export function Tile({ box, parts, className }: { box: string; parts: Part[]; className?: string }) {
  return (
    <svg aria-hidden viewBox={box} fill="none" strokeLinecap="round" strokeLinejoin="round" className={cn("block size-full", className)}>
      <Parts list={parts} />
    </svg>
  );
}

/** Tabs that keep the tools to one screenful. Arrow keys move between them. */
export function Tabs({ id, names, value, onPick }: { id: string; names: readonly string[]; value: number; onPick: (i: number) => void }) {
  const row = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={row}
      role="tablist"
      aria-label="Drawing tools"
      className="grid auto-cols-fr grid-flow-col border-b-[3px] border-frame"
      onKeyDown={(e) => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        const to = (value + step + names.length) % names.length;
        onPick(to);
        row.current?.querySelectorAll<HTMLElement>("[role=tab]")[to]?.focus();
      }}
    >
      {names.map((name, i) => (
        <button
          key={name}
          type="button"
          role="tab"
          id={`${id}-tab-${i}`}
          aria-selected={value === i}
          aria-controls={`${id}-tools`}
          tabIndex={value === i ? 0 : -1}
          onClick={() => onPick(i)}
          className={cn(
            "min-h-12 border-l-[3px] border-frame px-2 font-semibold transition-colors first:border-l-0 focus-visible:outline-offset-[-5px]",
            value === i ? "bg-ink text-paper" : "hover:bg-panel",
          )}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
