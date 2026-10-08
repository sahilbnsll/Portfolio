import type { CSSProperties } from "react";

/**
 * Small helpers shared by the project pictures (`*-visuals.tsx` in this folder). Every picture is an
 * ILLUSTRATION of how a project works, not a screenshot, and says so with this label in its top-right
 * corner. It shows only facts from that project's entry in `src/data/projects.json`.
 */

/** Pass CSS custom properties (`--i`, `--d`, `--t`) through `style`. */
export const vars = (v: Record<string, string | number>) => v as CSSProperties;

export const Illustration = () => (
  <span className="absolute right-2.5 top-1.5 font-mono text-micro tracking-widest text-muted-foreground/80">illustration</span>
);
