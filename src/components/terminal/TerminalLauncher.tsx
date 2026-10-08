"use client";

import { useTerminal } from "@/contexts/TerminalContext";
import { Button } from "@/components/ui/Button";

/**
 * The home page's "explore by terminal" card. The terminal is one window for the whole
 * site (header button, Ctrl+`), so this is a way in, not a second copy. The preview is a
 * still picture of the window, not a live shell.
 */
export default function TerminalLauncher() {
  const { open, preload, state } = useTerminal();
  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-4 shadow-e1 sm:flex-row sm:items-center sm:p-6">
      <div aria-hidden="true" className="w-full max-w-sm shrink-0 overflow-hidden rounded-xl border border-term-line bg-term text-left shadow-e2 sm:w-[19rem]">
        <div className="flex h-7 items-center gap-1.5 border-b border-term-line bg-term-chrome px-3">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-2 font-mono text-micro text-term-muted">sahil — zsh</span>
        </div>
        <div className="space-y-1 px-3 py-3 font-mono text-micro leading-relaxed">
          <p>
            <span className="text-term-accent">sahil@portfolio</span> <span className="text-term-info">~</span> <span className="text-term-muted">%</span>{" "}
            <span className="font-medium text-term-accent">help</span>
          </p>
          <p className="text-term-accent">Sahil Terminal — a read-only shell over this portfolio.</p>
          <p>
            <span className="text-term-accent">sahil@portfolio</span> <span className="text-term-info">~</span> <span className="text-term-muted">%</span>{" "}
            <span className="term-cursor inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-term-fg" />
          </p>
        </div>
      </div>

      <div className="min-w-0">
        <p className="text-body text-muted-foreground">
          A read-only shell over this portfolio: <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[0.85em] text-foreground">cd</code> into
          projects and articles, <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[0.85em] text-foreground">cat</code> a case study,{" "}
          <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[0.85em] text-foreground">grep</code> across everything, or{" "}
          <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[0.85em] text-foreground">neofetch</code> for what this site is built with.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button variant="outline" onClick={open} onPointerEnter={preload} onFocus={preload} aria-expanded={state === "open"} aria-controls="terminal-window">
            Open terminal
          </Button>
          <span className="text-small text-muted-foreground">
            or press <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-micro text-foreground">Ctrl</kbd>{" "}
            <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-micro text-foreground">`</kbd>
          </span>
        </div>
      </div>
    </div>
  );
}
