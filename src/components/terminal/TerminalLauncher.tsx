"use client";

import { useTerminal } from "@/contexts/TerminalContext";

/**
 * The home page's "explore by terminal" card. The terminal is one window for the whole
 * site (header button, Ctrl+`), so this is a way in, not a second copy. The preview is a
 * still picture of the window, not a live shell.
 */
export default function TerminalLauncher() {
  const { open, preload, state } = useTerminal();
  return (
    <div className="comic-panel screentone flex flex-col gap-5 rounded-md bg-panel p-4 sm:flex-row sm:items-center sm:p-6">
      <div aria-hidden="true" className="w-full max-w-sm shrink-0 overflow-hidden rounded-md border-2 border-frame bg-term text-left shadow-[4px_4px_0_rgb(var(--accent))] sm:w-[19rem]">
        <div className="flex h-8 items-center gap-1.5 border-b-2 border-[#0b0a09] bg-term-chrome px-3">
          <span className="size-2.5 rounded-full border-[1.5px] border-[#0b0a09] bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full border-[1.5px] border-[#0b0a09] bg-[#febc2e]" />
          <span className="size-2.5 rounded-full border-[1.5px] border-[#0b0a09] bg-[#28c840]" />
          <span className="ml-auto border-2 border-[#0b0a09] bg-[#f4efe4] px-1.5 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-[#15171a]">sahil — zsh</span>
        </div>
        <div className="term-tone space-y-1 px-3 py-3 font-mono text-[0.72rem] leading-relaxed">
          <p>
            <span className="text-term-accent">sahil@portfolio</span> <span className="text-term-info">~</span> <span className="text-term-muted">%</span>{" "}
            <span className="font-medium text-term-accent">help</span>
          </p>
          <p className="text-term-accent">Sahil Terminal — a read-only shell over this portfolio.</p>
          <p>
            <span className="text-term-accent">sahil@portfolio</span> <span className="text-term-info">~</span> <span className="text-term-muted">%</span>{" "}
            <span className="term-cursor inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-term-accent" />
          </p>
        </div>
      </div>

      <div className="min-w-0">
        <p className="text-base text-ink-2">
          A read-only shell over this portfolio: <code className="rounded bg-panel px-1 py-0.5 font-mono text-[0.85em] text-ink">cd</code> into
          projects and articles, <code className="rounded bg-panel px-1 py-0.5 font-mono text-[0.85em] text-ink">cat</code> a case study,{" "}
          <code className="rounded bg-panel px-1 py-0.5 font-mono text-[0.85em] text-ink">grep</code> across everything, or{" "}
          <code className="rounded bg-panel px-1 py-0.5 font-mono text-[0.85em] text-ink">neofetch</code> for what this site is built with.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" className="btn-ghost" onClick={open} onPointerEnter={preload} onFocus={preload} aria-expanded={state === "open"} aria-controls="terminal-window">
            Open terminal
          </button>
          <span className="text-sm text-ink-2">
            or press <kbd className="rounded border border-line bg-panel px-1.5 py-0.5 font-mono text-[0.72rem] text-ink">Ctrl</kbd>{" "}
            <kbd className="rounded border border-line bg-panel px-1.5 py-0.5 font-mono text-[0.72rem] text-ink">`</kbd>
          </span>
        </div>
      </div>
    </div>
  );
}
