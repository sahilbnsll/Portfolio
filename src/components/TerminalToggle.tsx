"use client";

import { Terminal } from "lucide-react";
import { useTerminal } from "@/contexts/TerminalContext";

/**
 * Header button for the terminal window: the icon alone, like the chat button beside it.
 * Opens the window, closes it when open, and restores it when minimized. A dot on the icon
 * shows that a session is open or minimized.
 */
export default function TerminalToggle({ id }: { id?: string }) {
  const { state, toggle, preload } = useTerminal();
  const label = state === "open" ? "Close terminal" : state === "minimized" ? "Restore terminal" : "Open terminal";

  return (
    <button
      type="button"
      id={id}
      className="grid size-10 place-items-center rounded-full text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
      onClick={toggle}
      onPointerEnter={preload}
      onFocus={preload}
      aria-label={label}
      aria-expanded={state === "open"}
      aria-controls="terminal-window"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+Backquote"
      title={`${label} (Ctrl+\`)`}
    >
      <span className="relative grid place-items-center">
        <Terminal className="size-[18px]" aria-hidden="true" />
        {state !== "closed" ? (
          <span aria-hidden="true" className="absolute -right-1 -top-1 size-1.5 rounded-full bg-accent ring-2 ring-paper" />
        ) : null}
      </span>
    </button>
  );
}
