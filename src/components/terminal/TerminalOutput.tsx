"use client";

import { memo } from "react";
import { cn } from "@/lib/utils";
import { linkify, tokenizeCommand, type CommandTone } from "@/lib/terminal/highlight";
import { promptDir } from "@/lib/terminal/fs";
import { PROMPT_USER } from "@/lib/terminal/shell";
import type { TLine, Tone } from "@/lib/terminal/types";
import type { Entry } from "./useTerminalSession";

/** `sahil@portfolio projects %`, coloured like a macOS zsh prompt. */
export function Prompt({ cwd }: { cwd: string }) {
  return (
    <span className="select-none whitespace-nowrap">
      <span className="text-term-accent">{PROMPT_USER}</span> <span className="text-term-info">{promptDir(cwd)}</span>{" "}
      <span className="text-term-muted">%</span>
    </span>
  );
}

const TONE: Record<Tone, string> = {
  muted: "text-term-muted",
  info: "text-term-info",
  success: "text-term-accent",
  warn: "text-term-warn",
  error: "text-term-error",
};

const COMMAND_TONE: Record<CommandTone, string> = {
  cmd: "font-medium text-term-accent",
  flag: "text-term-info",
  path: "text-term-fg",
  string: "text-term-warn",
  operator: "text-term-muted",
  var: "text-term-info",
  text: "text-term-fg",
  dim: "",
};

/** Text with URLs and emails as links. */
function Linked({ text }: { text: string }) {
  return (
    <>
      {linkify(text).map((p, i) =>
        p.href ? (
          <a
            key={i}
            href={p.href}
            {...(p.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
            className="text-term-info underline decoration-term-info/40 underline-offset-2 transition-colors duration-quick hover:decoration-term-info focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-term-info"
          >
            {p.text}
          </a>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

function LineView({ line }: { line: TLine }) {
  switch (line.kind) {
    case "heading":
      return (
        // a comic caption: cream box, ink text, hard orange shadow
        <div className="my-2">
          <span className="inline-block border-2 border-[#0b0a09] bg-[#f4efe4] px-2 py-0.5 text-[0.78rem] font-bold uppercase tracking-[0.1em] text-[#15171a] shadow-[3px_3px_0_#fb923c]">
            {line.text}
          </span>
        </div>
      );
    case "row": {
      const key = line.style === "key";
      return (
        <div className={cn("grid gap-x-4 sm:items-baseline", key ? "grid-cols-[6.25rem_1fr] sm:grid-cols-[8rem_1fr]" : "sm:grid-cols-[minmax(0,15rem)_1fr]")}>
          <span
            className={cn(
              "break-words",
              line.style === "dir" ? "font-medium text-term-info" : key ? "text-term-accent" : "text-term-fg",
            )}
          >
            {line.name}
          </span>
          {line.desc ? (
            <span className="break-words text-term-fg-2">
              <Linked text={line.desc} />
            </span>
          ) : null}
        </div>
      );
    }
    case "tip":
      return (
        <div className="mt-2 flex items-baseline gap-2 text-term-warn">
          <span className="shrink-0 bg-term-info px-1.5 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#15171a]">Tip</span>
          <span>
            <Linked text={line.text} />
          </span>
        </div>
      );
    default:
      return (
        <div className={cn("whitespace-pre-wrap break-words", line.tone ? TONE[line.tone] : "text-term-fg-2", !line.text && "min-h-[1lh]")}>
          <Linked text={line.text} />
        </div>
      );
  }
}

const EntryView = memo(function EntryView({ entry }: { entry: Entry }) {
  if (entry.kind === "line") return <LineView line={entry.line} />;
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <Prompt cwd={entry.cwd} />
      <span className="min-w-0 whitespace-pre-wrap break-words">
        {tokenizeCommand(entry.text).map((t, i) => (
          <span key={i} className={COMMAND_TONE[t.tone]}>
            {t.text}
          </span>
        ))}
      </span>
    </div>
  );
});

/** The scrollback. Memoised so typing in the prompt does not re-render it. */
export const OutputList = memo(function OutputList({ entries }: { entries: Entry[] }) {
  return (
    <>
      {entries.map((e) => (
        <EntryView key={e.id} entry={e} />
      ))}
    </>
  );
});
