/**
 * Display helpers: colouring an echoed command (the reference terminal's bash tokenizer,
 * trimmed to this shell's grammar) and turning URLs and emails in output into links.
 */

export type CommandTone = "cmd" | "flag" | "path" | "string" | "operator" | "var" | "text" | "dim";

const TOKEN = /(\s+)|("(?:[^"\\]|\\.)*"?|'[^']*'?)|(&&|[;|])|(\$\w+)|(\S+)/g;

/** Splits a command line into coloured pieces. Concatenating the pieces gives the input back. */
export function tokenizeCommand(input: string): { text: string; tone: CommandTone }[] {
  const parts: { text: string; tone: CommandTone }[] = [];
  let expectCommand = true;
  for (const m of input.matchAll(TOKEN)) {
    const [text, space, str, op, variable] = m;
    if (space) parts.push({ text, tone: "dim" });
    else if (str) {
      parts.push({ text, tone: "string" });
      expectCommand = false;
    } else if (op) {
      parts.push({ text, tone: "operator" });
      expectCommand = true;
    } else if (variable) {
      parts.push({ text, tone: "var" });
      expectCommand = false;
    } else if (expectCommand) {
      parts.push({ text, tone: "cmd" });
      expectCommand = false;
    } else if (/^-/.test(text)) parts.push({ text, tone: "flag" });
    else if (/[/~]|^\.{1,2}$/.test(text)) parts.push({ text, tone: "path" });
    else parts.push({ text, tone: "text" });
  }
  return parts;
}

const LINK =
  /(https?:\/\/[^\s)]+)|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)|\b((?:www\.)?(?:github\.com|linkedin\.com|x\.com|cal\.com|medium\.com|sahilbansal\.net|[\w-]+\.medium\.com|openstreetmap\.org)(?:\/[^\s)]*)?)/g;

/** Text split into plain and linked parts. Trailing punctuation stays outside the link. */
export function linkify(text: string): { text: string; href?: string }[] {
  const parts: { text: string; href?: string }[] = [];
  let at = 0;
  for (const m of text.matchAll(LINK)) {
    const start = m.index ?? 0;
    const raw = m[0];
    const trimmed = raw.replace(/[.,;:!?]+$/, "");
    if (start > at) parts.push({ text: text.slice(at, start) });
    const href = m[1] ? trimmed : m[2] ? `mailto:${trimmed}` : `https://${trimmed}`;
    parts.push({ text: trimmed, href });
    at = start + trimmed.length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts.length ? parts : [{ text }];
}
