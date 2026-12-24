import { H, INKS, toPath, W, WIDTHS, type Stroke } from "@/lib/wall";

/** Strokes as a picture. The paper stays white in dark mode: it's a print. */
export default function Drawing({ strokes, label }: { strokes: Stroke[]; label?: string }) {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full bg-[#fffdf8]"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {strokes.map((s, i) => (
        <path key={i} d={toPath(s.p)} fill="none" stroke={INKS[s.c]} strokeWidth={WIDTHS[s.w]} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}
