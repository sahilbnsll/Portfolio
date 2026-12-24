"use client";

import { useId, useState } from "react";
import { MoveHorizontal } from "lucide-react";
import type { Drawing } from "@/data/before-after";
import { cn } from "@/lib/utils";

const FILL = { ink: "fill-ink", flood: "fill-flood", bad: "fill-accent", plain: "fill-paper" };
const TEXT = { ink: "fill-paper", flood: "fill-flood-ink", bad: "fill-accent-ink", plain: "fill-ink" };

function Sketch({ d, className }: { d: Drawing; className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 400 380" aria-hidden className={cn("block w-full", className)}>
      <defs>
        <marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 10 5 0 10z" className="fill-ink" />
        </marker>
      </defs>
      {d.lines.map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-ink" strokeWidth="2.5" markerEnd={`url(#${id})`} />
      ))}
      {d.boxes.map((b, i) => {
        const h = b.h ?? 46;
        const tone = b.tone ?? "plain";
        return (
          <g key={i}>
            <rect x={b.x} y={b.y} width={b.w} height={h} strokeWidth="2.5" className={cn("stroke-frame", FILL[tone])} />
            {b.text.map((t, n) => (
              <text
                key={t}
                x={b.x + b.w / 2}
                y={b.y + h / 2 + (n - (b.text.length - 1) / 2) * 20 + 6}
                textAnchor="middle"
                fontSize="17"
                fontWeight="600"
                className={TEXT[tone]}
              >
                {t}
              </text>
            ))}
          </g>
        );
      })}
      {d.notes?.map((n) => (
        <text
          key={n.text}
          x={n.x}
          y={n.y}
          textAnchor={n.x === 200 ? "middle" : "start"}
          fontSize={n.big ? 30 : 17}
          className={n.big ? "fill-ink font-serif" : "fill-ink-2"}
        >
          {n.text}
        </text>
      ))}
    </svg>
  );
}

/** Drag the ink line: the old design on its left, the new one on its right. */
export default function BeforeAfter({ before, after }: { before: Drawing; after: Drawing }) {
  // percent of the width that shows the old design
  const [at, setAt] = useState(78);
  return (
    <div className="mb-8 max-w-[36rem]">
      <p className="sr-only">
        {before.says} {after.says}
      </p>
      <div className="relative select-none overflow-hidden border-[3px] border-frame bg-paper has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-accent">
        <div className="bg-panel pb-3 pt-14" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}>
          <Sketch d={before} />
        </div>
        <div className="absolute inset-0 bg-paper pb-3 pt-14" style={{ clipPath: `inset(0 0 0 ${at}%)` }}>
          <Sketch d={after} />
        </div>
        <span aria-hidden className={cn("comic-caption absolute left-3 top-3 transition-opacity", at < 22 && "opacity-0")}>
          Before
        </span>
        <span aria-hidden className={cn("comic-caption absolute right-3 top-3 transition-opacity", at > 88 && "opacity-0")}>
          After
        </span>
        <span aria-hidden className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-frame" style={{ left: `${at}%` }}>
          <span className="absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-frame bg-flood text-flood-ink">
            <MoveHorizontal className="size-5" />
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={at}
          onChange={(e) => setAt(Number(e.target.value))}
          aria-label="Compare the old design with the new one"
          aria-valuetext={at > 95 ? "All before" : at < 5 ? "All after" : `${at}% before, ${100 - at}% after`}
          className="!absolute inset-0 !m-0 !h-full w-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>
    </div>
  );
}
