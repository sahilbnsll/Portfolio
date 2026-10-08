// A case study's `description` ("**Problem:** ...\n**Solution:** ...\n**Impact:** ...") split into the
// ordered steps the story strip draws (src/components/case-study/StoryStrip.tsx). Pure, so it is
// unit-tested in Node. Text before the first label is not a step and is left out.

export type StoryKind = "problem" | "solution" | "impact" | "other";
export type StoryPart = { kind: StoryKind; label: string; text: string };

/** "**Problem:**" or "**Problem**:" at any position. */
const MARKER = /\*\*\s*([A-Za-z][A-Za-z /&-]{0,30}?)\s*(?::\s*\*\*|\*\*\s*:)/g;

export function storyKind(label: string): StoryKind {
  const l = label.toLowerCase();
  if (/problem|challenge|context|situation/.test(l)) return "problem";
  if (/solution|approach|action|built/.test(l)) return "solution";
  if (/impact|result|outcome/.test(l)) return "impact";
  return "other";
}

/** Plain text from a markdown sentence: emphasis, inline code and links unwrapped, spaces collapsed. */
export function stripInlineMarkdown(s: string): string {
  return s
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*|__/g, "")
    .replace(/(^|[\s(])[*_]([^*_\s][^*_]*?)[*_](?=[\s).,;:!?]|$)/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseStory(description: string): StoryPart[] {
  const marks = [...description.matchAll(MARKER)];
  return marks
    .map((m, i) => {
      const start = (m.index ?? 0) + m[0].length;
      const end = i + 1 < marks.length ? (marks[i + 1].index ?? description.length) : description.length;
      const label = m[1].trim();
      return { kind: storyKind(label), label, text: stripInlineMarkdown(description.slice(start, end)) };
    })
    .filter((p) => p.text.length > 0);
}
