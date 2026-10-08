// Stack entries (projects.json `detail.stackHighlights` or `tags`) as the tiles StackTiles draws
// (src/components/case-study/StackTiles.tsx): a short name, an optional note, and a logo when the tool
// has one. Pure, so it is unit-tested in Node.

import { getToolIcon, TOOL_ICONS, type ToolIconDef } from "@/lib/tool-icons";
import { initials } from "@/lib/logo-grid";

export type StackItem = {
  source: string;
  /** Short head of the entry: "Zustand", "Two-axis task sizing". */
  name: string;
  /** The rest, if any: "for persistent client state". Outer parentheses dropped. */
  note: string | null;
  icon: ToolIconDef | null;
  initials: string;
};

/** Where a long entry splits into name + note: the first of these, if the name stays a name. */
const SEPARATORS = [": ", " (", " with ", " for ", " via ", ", ", " — ", " – ", " - "];

export function splitStackItem(source: string): { name: string; note: string | null } {
  const s = source.replace(/\s+/g, " ").trim();
  let best: { at: number; sep: string } | null = null;
  for (const sep of SEPARATORS) {
    const at = s.indexOf(sep);
    if (at >= 2 && (best === null || at < best.at)) best = { at, sep };
  }
  if (!best) return { name: s, note: null };
  const name = s.slice(0, best.at).trim();
  let note = s.slice(best.at + (best.sep === " (" ? 1 : best.sep.length)).trim();
  if (best.sep.trim() === "with" || best.sep.trim() === "for" || best.sep.trim() === "via") note = `${best.sep.trim()} ${note}`;
  // "(ES2022)" -> "ES2022", but "(a, b) gates every release" keeps its brackets.
  if (/^\([^()]*\)$/.test(note)) note = note.slice(1, -1).trim();
  return { name, note: note || null };
}

/** Every name a logo answers to: its key, its display name, and the key without a vendor prefix. */
const ALIASES: { alias: string; key: string }[] = Object.entries(TOOL_ICONS)
  .flatMap(([key, def]) => [key, def.name, key.replace(/^AWS\s+/, "")].map((alias) => ({ alias, key })))
  .sort((a, b) => b.alias.length - a.alias.length);

/**
 * The logo for an entry: an exact `getToolIcon` match first, otherwise a tool the entry STARTS with
 * ("Python 3.11+", "AWS EC2 + Docker", "Jira (board)"), never one merely mentioned later on.
 */
export function resolveStackIcon(source: string): ToolIconDef | null {
  const s = source.trim();
  const exact = getToolIcon(s);
  if (exact) return exact;
  const lower = s.toLowerCase();
  for (const { alias, key } of ALIASES) {
    const a = alias.toLowerCase();
    if (lower === a || (lower.startsWith(a) && !/[a-z0-9]/.test(lower.charAt(a.length)))) return getToolIcon(key);
  }
  return null;
}

/** Two letters for an entry with no logo, from its words (version numbers and counts skipped). */
export function stackInitials(name: string): string {
  const words = name.split(/\s+/).filter((w) => /^[A-Za-z@]/.test(w)).map((w) => w.replace(/^@/, ""));
  return initials(words.length ? words.join(" ") : name);
}

export function toStackItems(items: string[]): StackItem[] {
  return items
    .map((source) => source.trim())
    .filter(Boolean)
    .map((source) => {
      const { name, note } = splitStackItem(source);
      return { source, name, note, icon: resolveStackIcon(source), initials: stackInitials(name) };
    });
}
