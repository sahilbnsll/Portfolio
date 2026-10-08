import type * as React from "react";
import { cn } from "@/lib/utils";

export type SwapProps = {
  /** False shows `from`, true shows `to`. */
  swapped: boolean;
  from: React.ReactNode;
  to: React.ReactNode;
  className?: string;
};

/**
 * Enterprise state swap component adapted from Reactive Resume (MIT).
 * Two states in one spot (such as Copy → Copied, Terminal Run → Running).
 * Both stay laid out in one CSS grid cell, so the container's width/height never jumps.
 * The incoming state fades and scales up from 85% out of a subtle 2px blur over 200ms (D2),
 * and the outgoing one leaves in 140ms (D2 * EXIT).
 */
export function Swap({ swapped, from, to, className }: SwapProps) {
  const layer = (shown: boolean) =>
    cn(
      "col-start-1 row-start-1 inline-flex items-center justify-center gap-[inherit] transition-[opacity,transform,filter] ease-enter",
      shown
        ? "duration-standard opacity-100 scale-100 blur-0"
        : "scale-[0.85] opacity-0 blur-[2px] duration-exit pointer-events-none"
    );

  return (
    <span data-slot="swap" className={cn("inline-grid gap-[inherit]", className)}>
      <span aria-hidden={swapped || undefined} className={layer(!swapped)}>
        {from}
      </span>
      <span aria-hidden={!swapped || undefined} className={layer(swapped)}>
        {to}
      </span>
    </span>
  );
}
