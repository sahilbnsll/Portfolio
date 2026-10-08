import type { Effect, Result, TLine, Tone } from "./types";

export const out = (text: string, tone?: Tone): TLine => ({ kind: "out", text, ...(tone ? { tone } : {}) });
export const heading = (text: string): TLine => ({ kind: "heading", text });
export const row = (name: string, desc?: string, style?: "dir" | "file" | "key"): TLine => ({
  kind: "row",
  name,
  ...(desc ? { desc } : {}),
  ...(style ? { style } : {}),
});
export const tip = (text: string): TLine => ({ kind: "tip", text });
export const blank = (): TLine => out("");

export const ok = (lines: TLine[] = [], extra: Partial<Result> = {}): Result => ({ lines, ok: true, ...extra });
export const fail = (lines: TLine[] | string, extra: Partial<Result> = {}): Result => ({
  lines: typeof lines === "string" ? [out(lines, "error")] : lines,
  ok: false,
  ...extra,
});
export const withEffect = (lines: TLine[], effect: Effect, extra: Partial<Result> = {}): Result => ({
  lines,
  ok: true,
  effects: [effect],
  ...extra,
});

/** A titled block, like the portfolio's other sections: blank, heading, rows, blank. */
export const section = (title: string, rows: (TLine | string)[] = []): TLine[] => [
  blank(),
  heading(title),
  ...rows.map((r) => (typeof r === "string" ? out(r) : r)),
  blank(),
];

/** The text a line shows, for grep and pipes. */
export function plain(line: TLine): string {
  switch (line.kind) {
    case "heading":
      return `=== ${line.text} ===`;
    case "row":
      return line.desc ? `${line.name}  ${line.desc}` : line.name;
    case "tip":
      return `Tip: ${line.text}`;
    default:
      return line.text;
  }
}
