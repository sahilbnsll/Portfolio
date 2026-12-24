import { cn } from "@/lib/utils";

/** One inked cell per requirement, filled when it's met. The numbers beside it say the same. */
export default function FitCells({ have, total, className }: { have: number; total: number; className?: string }) {
  return (
    <span aria-hidden className={cn("flex flex-wrap gap-1.5", className)}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          style={{ transitionDelay: `${i * 25}ms` }}
          className={cn("h-6 w-4 -skew-x-12 border-2 border-frame transition-colors duration-200 motion-reduce:transition-none", i < have && "bg-accent")}
        />
      ))}
    </span>
  );
}
