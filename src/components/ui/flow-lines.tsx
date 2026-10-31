/**
 * Slow contour lines drifting across a background, like traffic on a network map (adapted from
 * LumaCV's FloatingPaths). Pure SVG + CSS (src/app/motion.css): each path has pathLength 1, so one
 * dash pattern fits every curve, and the dashes crawl along it. Still under reduced motion.
 */
const PATHS = Array.from({ length: 18 }, (_, i) => {
  const k = i * 10;
  return {
    d: `M-${380 - k} -${189 + i * 12}C-${380 - k} -${189 + i * 12} -${312 - k} ${216 - i * 12} ${152 - k} ${343 - i * 12}C${616 - k} ${470 - i * 12} ${684 - k} ${875 - i * 12} ${684 - k} ${875 - i * 12}`,
    width: 0.5 + i * 0.05,
    opacity: 0.1 + i * 0.035,
    dur: `${22 + ((i * 7) % 13)}s`,
  };
});

export function FlowLines({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={["flow-lines pointer-events-none", className].filter(Boolean).join(" ")}
      viewBox="0 0 696 316"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
    >
      {PATHS.map((p, i) => (
        <path
          key={i}
          d={p.d}
          pathLength={1}
          stroke="currentColor"
          strokeWidth={p.width}
          strokeOpacity={p.opacity}
          style={{ "--dur": p.dur } as React.CSSProperties}
        />
      ))}
    </svg>
  );
}
