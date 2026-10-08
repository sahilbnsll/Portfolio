/**
 * Terminal engine types. The engine (src/lib/terminal/) is pure: it takes a command line and
 * an environment and returns lines to print plus effects for the UI to perform. It touches
 * neither the DOM nor React, so every command is unit-tested in Node.
 */

export type Tone = "muted" | "info" | "success" | "warn" | "error";

/** One line of terminal output. */
export type TLine =
  | { kind: "out"; text: string; tone?: Tone }
  | { kind: "heading"; text: string }
  /** Two columns: a name (directory, file or key) and a description or value. */
  | { kind: "row"; name: string; desc?: string; style?: "dir" | "file" | "key" }
  | { kind: "tip"; text: string };

/** Things only the UI can do. */
export type Effect =
  | { type: "navigate"; path: string }
  | { type: "scroll"; id: string }
  | { type: "clear" }
  | { type: "close" }
  | { type: "theme"; value: "light" | "dark" | "toggle" };

export interface Result {
  lines: TLine[];
  /** Exit status: false stops an `&&` chain. */
  ok: boolean;
  /** New working directory, when the command changed it. */
  cwd?: string;
  effects?: Effect[];
  /** Simulated work: the UI shows a spinner for this long before printing. */
  busyMs?: number;
  busyLabel?: string;
}

/** What only the browser knows; passed in so the engine stays pure. */
export interface Runtime {
  theme: "light" | "dark";
  viewport?: { width: number; height: number };
  locale?: string;
  timeZone?: string;
  /** Milliseconds since the page loaded. */
  uptimeMs?: number;
  now?: Date;
  commit?: { sha?: string; ref?: string };
}

export interface Env {
  /** Absolute working directory, e.g. /Users/sahil/projects. */
  cwd: string;
  history: readonly string[];
  runtime: Runtime;
}

export interface Ctx {
  env: Env;
  args: string[];
  /** Output of the previous stage of a pipeline, when there is one. */
  stdin?: TLine[];
}

export type CommandGroup = "Navigate" | "Portfolio" | "Shell";

export interface Command {
  name: string;
  group: CommandGroup;
  /** e.g. `cat <file>`; shown by `help` and `man`. */
  usage: string;
  summary: string;
  run: (ctx: Ctx) => Result;
  /** Not listed by `help` (still runs). */
  hidden?: boolean;
}
