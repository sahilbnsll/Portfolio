import { ALIASES, COMMANDS, runCommand } from "./commands";
import { promptDir } from "./fs";
import { fail, ok, out, tip } from "./lines";
import { TOOL_NAMES } from "./tools";
import type { Effect, Env, Result, TLine } from "./types";

/** zsh's default prompt: `sahil@portfolio projects %`. */
export const PROMPT_USER = "sahil@portfolio";
export const promptText = (cwd: string): string => `${PROMPT_USER} ${promptDir(cwd)} %`;

/** Typed automatically the first time the window opens. */
export const INTRO_COMMAND = "neofetch";

const MAX_LINE = 500;

type Op = "&&" | ";" | "|";
type Piece = { word: string } | { op: Op };

/** Splits a line into words and operators (`&&`, `;`, `|`), honouring '…' and "…" quotes. */
function lex(line: string): Piece[] | "unterminated" {
  const pieces: Piece[] = [];
  let cur = "";
  let has = false;
  let quote: '"' | "'" | null = null;
  const flush = () => {
    if (has) pieces.push({ word: cur });
    cur = "";
    has = false;
  };
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
      else if (ch === "\\" && quote === '"' && i + 1 < line.length) cur += line[++i];
      else cur += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      has = true;
    } else if (/\s/.test(ch)) flush();
    else if (ch === ";") {
      flush();
      pieces.push({ op: ";" });
    } else if (ch === "&" && line[i + 1] === "&") {
      flush();
      pieces.push({ op: "&&" });
      i++;
    } else if (ch === "|" && line[i + 1] !== "|") {
      flush();
      pieces.push({ op: "|" });
    } else {
      cur += ch;
      has = true;
    }
  }
  if (quote) return "unterminated";
  flush();
  return pieces;
}

interface Stage {
  /** How this stage is joined to the previous one. */
  join: ";" | "&&";
  pipeline: string[][];
}

function parse(line: string): Stage[] | string {
  const pieces = lex(line);
  if (pieces === "unterminated") return "zsh: unmatched quote";
  const stages: Stage[] = [];
  let join: Stage["join"] = ";";
  let pipeline: string[][] = [[]];
  // After `&&` or `|` a command must follow; a trailing `;` is fine, as in a real shell.
  let dangling: Op | null = null;
  const close = (next?: Stage["join"]) => {
    if (pipeline.some((p) => p.length === 0) && (pipeline.length > 1 || next)) return false;
    if (pipeline[0].length) stages.push({ join, pipeline });
    pipeline = [[]];
    if (next) join = next;
    return true;
  };
  for (const p of pieces) {
    if ("word" in p) {
      pipeline[pipeline.length - 1].push(p.word);
      dangling = null;
    } else if (p.op === "|") {
      pipeline.push([]);
      dangling = "|";
    } else {
      if (!close(p.op)) return `zsh: parse error near \`${p.op}'`;
      dangling = p.op === "&&" ? "&&" : null;
    }
  }
  if (dangling || !close()) return "zsh: parse error near end of line";
  return stages;
}

function distance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** Every name a person could type as a command. */
export const commandNames = (): string[] => [
  ...COMMANDS.filter((c) => !c.hidden).map((c) => c.name),
  ...Object.keys(ALIASES),
  ...TOOL_NAMES,
];

function unknown(name: string): Result {
  const near = commandNames()
    .map((c) => [c, distance(name, c)] as const)
    .filter(([, d]) => d <= Math.max(1, Math.min(2, Math.floor(name.length / 3))))
    .sort((a, b) => a[1] - b[1])[0]?.[0];
  return fail([
    out(`zsh: command not found: ${name}`, "error"),
    tip(near ? `Did you mean \`${near}\`? Type \`help\` for everything this shell can do.` : "Type `help` for everything this shell can do."),
  ]);
}

function runPipeline(pipeline: string[][], env: Env): Result {
  let stdin: TLine[] | undefined;
  let last: Result = ok();
  for (const words of pipeline) {
    let name = words[0].toLowerCase();
    let args = words.slice(1);
    const alias = ALIASES[name];
    if (alias) {
      const [head, ...tail] = alias.split(" ");
      name = head;
      args = [...tail, ...args];
    }
    try {
      last = runCommand(name, { env, args, stdin }) ?? unknown(words[0]);
    } catch {
      last = fail(`zsh: ${name}: internal error`);
    }
    stdin = last.lines;
  }
  return last;
}

/**
 * Runs one line the way a shell would: `a && b` (b only if a succeeded), `a ; b`, and
 * `a | grep x` pipes. Pure: returns what to print and what the UI should do.
 */
export function execute(line: string, env: Env): Result {
  if (!line.trim()) return ok();
  if (line.length > MAX_LINE) return fail("zsh: line too long");
  const stages = parse(line);
  if (typeof stages === "string") return fail(stages);

  const lines: TLine[] = [];
  const effects: Effect[] = [];
  let cwd = env.cwd;
  let success = true;
  let busyMs = 0;
  let busyLabel: string | undefined;

  for (const stage of stages) {
    if (stage.join === "&&" && !success) continue;
    const r = runPipeline(stage.pipeline, { ...env, cwd });
    lines.push(...r.lines);
    effects.push(...(r.effects ?? []));
    if (r.cwd) cwd = r.cwd;
    if (r.busyMs) {
      busyMs += r.busyMs;
      busyLabel ??= r.busyLabel;
    }
    success = r.ok;
  }
  return {
    lines,
    ok: success,
    ...(cwd !== env.cwd ? { cwd } : {}),
    ...(effects.length ? { effects } : {}),
    ...(busyMs ? { busyMs, busyLabel } : {}),
  };
}
