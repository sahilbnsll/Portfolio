import { createElement, memo } from "react";
import { H, W, type Art } from "@/lib/wall";
import { over, strokeParts, under, type Part } from "@/lib/wall-art";

/** Shapes from lib/wall-art.ts as elements. */
export const Parts = memo(function Parts({ list }: { list: Part[] }) {
  return list.map(({ tag, a, kids }, i) => createElement(tag, { key: i, ...a }, kids ? <Parts list={kids} /> : undefined));
});

/** A panel as a picture. Its colours stay the same in dark mode: it's a print. */
export default function Drawing({ art: { strokes, look }, label }: { art: Art; label?: string }) {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="block h-auto w-full"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <Parts list={under(look)} />
      <Parts list={strokes.map(strokeParts)} />
      <Parts list={over(look)} />
    </svg>
  );
}
