import { useId } from "react";
import { cn } from "@/lib/utils";

type DotPatternProps = React.SVGProps<SVGSVGElement> & {
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  cx?: number;
  cy?: number;
  cr?: number;
};

/** A field of dots behind whatever shares its (relative) parent. After "Quote" by @designali-in (21st.dev). */
export function DotPattern({ width = 24, height = 24, x = 0, y = 0, cx = 1, cy = 1, cr = 0.8, className, ...props }: DotPatternProps) {
  const id = useId();
  return (
    <svg aria-hidden="true" className={cn("pointer-events-none absolute inset-0 size-full fill-ink/25", className)} {...props}>
      <defs>
        <pattern id={id} width={width} height={height} patternUnits="userSpaceOnUse" x={x} y={y}>
          <circle cx={cx} cy={cy} r={cr} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

const CORNERS = ["-left-1.5 -top-1.5", "-right-1.5 -top-1.5", "-bottom-1.5 -left-1.5", "-bottom-1.5 -right-1.5"];

/** A line worth stopping for, in a frame with square corners and dots behind it. */
export function Quote({
  lead,
  children,
  source,
  className,
}: {
  lead?: string;
  children: React.ReactNode;
  source?: React.ReactNode;
  className?: string;
}) {
  return (
    <figure className={cn("relative border-2 border-accent bg-paper px-6 py-12 sm:px-12 sm:py-16 lg:px-20 lg:py-24", className)}>
      <DotPattern width={7} height={7} />
      {CORNERS.map((c) => (
        <span key={c} aria-hidden className={cn("absolute size-3 bg-accent", c)} />
      ))}
      <div className="relative mx-auto w-fit max-w-5xl">
        {lead && <p className="mb-3 text-lg font-semibold text-accent sm:text-xl">{lead}</p>}
        <blockquote className="display text-balance text-[clamp(2.1rem,6.2vw,5rem)] leading-[1.06]">{children}</blockquote>
        {source && <figcaption className="mt-6">{source}</figcaption>}
      </div>
    </figure>
  );
}

export default DotPattern;
