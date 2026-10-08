// Metric strings from projects.json (`metrics`, `detail.results`) turned into the parts a metric tile
// draws (src/components/case-study/MetricTiles.tsx). Pure, so it is unit-tested in Node. Nothing is
// invented: every piece of a parsed metric is a substring of the original, which the tile also keeps
// whole for screen readers.
//
// Three kinds:
// - "value": a headline number becomes a big figure ("99.99%", "$40k/year", "1,000+", "Zero"), the
//   rest of its clause a short label, other comma-separated clauses small extras.
// - "shift": "A → B" / "A -> B" (or "Hours to seconds"): from, to and a label.
// - "text": anything else ("Prometheus + Grafana"), shown as a chip.

export type Figure = {
  /** Comparator, sign and currency before the number: "<", "-", "$". */
  prefix: string;
  /** The number exactly as written ("1,000", "99.99", "40"), or a word figure ("Zero"). */
  num: string;
  /** Numeric value of `num`, or null for a word figure. */
  value: number | null;
  /** Digits after the decimal point in `num` (99.99 -> 2). */
  decimals: number;
  /** `num` uses thousands separators (1,000). */
  grouped: boolean;
  /** Figure-sized, right after the number: "%", "+", "k". */
  suffix: string;
  /** Smaller, after the figure: "/year", " minutes", "-API", "/148". */
  unit: string;
  /** Count up from 0? Plain numbers only: not bounds ("<5") and not word figures ("Zero"). */
  countable: boolean;
};

export type Shift = { from: string; to: string };

/** A trailing parenthetical, e.g. "(2,753 -> 742 tokens)": its text, and a shift when it is one. */
export type Note = { text: string; shift: Shift | null };

export type Metric =
  | {
      kind: "value";
      source: string;
      figure: Figure;
      label: string;
      extras: string[];
      note: Note | null;
      /** 0-100 when the figure is a percentage (for a meter), else null. */
      percent: number | null;
    }
  | { kind: "shift"; source: string; from: string; to: string; label: string; note: Note | null }
  | { kind: "text"; source: string; text: string; note: Note | null };

const ARROW = /\s*(?:→|->|=>|⟶|➝|➔)\s*/;
const UNIT_WORD = "ms|seconds?|secs?|s|minutes?|mins?|min|hours?|hrs?|h|days?|weeks?|months?|tokens?";
/** A quantity such as "30 min", "<60 sec", "sub-100ms", "742 tokens", "2,753". */
const QTY = `(?:[<>~≤≥]\\s?|sub-|under\\s)?[$€£]?\\d[\\d,]*(?:\\.\\d+)?(?:\\s?(?:k|K|M|x|×|%|\\+))?(?:\\s?(?:${UNIT_WORD}))?(?![\\w])`;
const LEADING_QTY = new RegExp(`^${QTY}`);
const TRAILING_QTY = new RegExp(`${QTY}$`);
const TIME_WORD = /^(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?|hourly|daily|weekly|monthly|yearly)$/i;
/** Prepositions left dangling at the end of a label once its figure moved out ("provisioning in"). */
const DANGLING = /\s+(?:in|of|at|by|to|for|with|under|within|across|over|from)$/i;

const FIGURE =
  /(?<![\w.,])([<>~≤≥]\s?)?([-+−])?([$€£])?(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)([kKMBx×](?![a-zA-Z]))?(%)?(\+)?(\/(?:\d+|year|yr|month|mo|week|day|hour)\b)?(-[A-Za-z][\w]*)?/g;
const TIME_UNIT_AFTER = /^\s?(?:ms|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?)\b/i;
const WORD_FIGURE = /^zero(?=[\s-]|$)/i;

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** "main text (paren)" -> both parts; a parenthetical only counts at the very end. */
export function splitParen(s: string): { main: string; paren: string | null } {
  const m = s.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
  if (!m || !m[1].trim()) return { main: s, paren: null };
  return { main: m[1].trim(), paren: m[2].trim() || null };
}

/** "A → B rest" (one arrow) or "Hours to seconds rest" as from / to / label, or null. */
export function parseShift(text: string): { from: string; to: string; label: string } | null {
  const sides = text.split(ARROW);
  if (sides.length === 2) {
    let left = sides[0].trim();
    let right = sides[1].trim();
    let before = "";
    let after = "";

    const colon = left.lastIndexOf(":");
    if (colon >= 0) {
      before = left.slice(0, colon).trim();
      left = left.slice(colon + 1).trim();
    } else {
      const q = left.match(TRAILING_QTY);
      if (q && q.index !== undefined && q.index > 0) {
        before = left.slice(0, q.index).trim();
        left = q[0].trim();
      }
    }

    const lead = right.match(LEADING_QTY);
    if (lead) {
      after = right.slice(lead[0].length).trim();
      right = lead[0].trim();
    } else {
      const word = right.match(/^\S+/);
      if (word) {
        after = right.slice(word[0].length).trim();
        right = word[0];
      }
    }
    if (!left || !right) return null;
    return { from: left, to: right, label: squash([before, after].filter(Boolean).join(" ")) };
  }

  // "Hours to seconds per content cycle": only between two time words, so "to" in prose is safe.
  const to = text.match(/^(\S+)\s+to\s+(\S+)(.*)$/i);
  if (to && TIME_WORD.test(to[1]) && TIME_WORD.test(to[2])) {
    return { from: to[1], to: to[2], label: squash(to[3]) };
  }
  return null;
}

type Candidate = {
  clause: number;
  index: number;
  length: number;
  figure: Figure;
  strong: boolean;
  leading: boolean;
};

function figureCandidates(clause: string, clauseIndex: number): Candidate[] {
  const out: Candidate[] = [];
  const word = clause.match(WORD_FIGURE);
  if (word) {
    out.push({
      clause: clauseIndex,
      index: 0,
      length: word[0].length,
      figure: { prefix: "", num: word[0], value: null, decimals: 0, grouped: false, suffix: "", unit: "", countable: false },
      strong: false,
      leading: true,
    });
  }
  for (const m of clause.matchAll(FIGURE)) {
    const [whole, cmp = "", sign = "", cur = "", num, mag = "", pct = "", plus = "", per = "", hyphen = ""] = m;
    const index = m.index ?? 0;
    let unit = per + hyphen;
    let length = whole.length;
    if (!pct && !per && !hyphen) {
      const time = clause.slice(index + length).match(TIME_UNIT_AFTER);
      if (time) {
        unit = time[0];
        length += time[0].length;
      }
    }
    const decimals = num.includes(".") ? num.split(".")[1].length : 0;
    const strong = Boolean(cur || pct || plus || /[kKMB]/.test(mag) || /^\/[a-z]/i.test(per) || (cmp && unit));
    out.push({
      clause: clauseIndex,
      index,
      length,
      figure: {
        prefix: cmp + sign + cur,
        num,
        value: Number(num.replace(/,/g, "")),
        decimals,
        grouped: num.includes(","),
        suffix: mag + pct + plus,
        unit,
        countable: !cmp,
      },
      strong,
      leading: index === 0,
    });
  }
  return out;
}

export function parseNote(paren: string | null): Note | null {
  if (!paren) return null;
  const shift = parseShift(paren);
  return { text: paren, shift: shift && !shift.label ? { from: shift.from, to: shift.to } : null };
}

export function parseMetric(input: string): Metric {
  const source = squash(input);
  const { main, paren } = splitParen(source);
  const note = parseNote(paren);

  const shift = parseShift(main);
  if (shift) return { kind: "shift", source, ...shift, note };

  const clauses = main.split(/,\s+/).map((c) => c.trim()).filter(Boolean);
  const candidates = clauses.flatMap((c, i) => figureCandidates(c, i));
  const pick = candidates.find((c) => c.strong) ?? candidates.find((c) => c.leading);
  if (!pick) return { kind: "text", source, text: main, note };

  const clause = clauses[pick.clause];
  const before = clause.slice(0, pick.index).trim();
  const after = clause.slice(pick.index + pick.length).replace(/^-/, "").trim();
  const label = squash(before ? `${before.replace(DANGLING, "")} ${after}` : after);
  const extras = clauses.filter((_, i) => i !== pick.clause);
  const { figure } = pick;
  const percent = figure.suffix.includes("%") && figure.value !== null ? Math.min(100, Math.abs(figure.value)) : null;
  return { kind: "value", source, figure, label, extras, note, percent };
}

/** The figure's number at `value` in the original's format: same decimals, same thousands commas. */
export function formatCount(value: number, figure: Pick<Figure, "decimals" | "grouped">): string {
  const fixed = Math.max(0, value).toFixed(figure.decimals);
  if (!figure.grouped) return fixed;
  const [int, frac] = fixed.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return frac !== undefined ? `${grouped}.${frac}` : grouped;
}

/** Ease-out (cubic) for the count-up: fast start, gentle landing. */
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
