"use client";

import { Terminal } from "lucide-react";
import { useTerminal } from "@/contexts/TerminalContext";
import { Button } from "./ui/Button";

/**
 * Header button for the terminal window: the icon alone, like the chat button beside it.
 * Opens the window, closes it when open, and restores it when minimized. A dot on the icon
 * shows that a session is open or minimized.
 */
export default function TerminalToggle() {
  const { state, toggle, preload } = useTerminal();
  const label = state === "open" ? "Close terminal" : state === "minimized" ? "Restore terminal" : "Open terminal";

  return (
    <Button
      id="terminal-toggle"
      variant="ghost"
      onClick={toggle}
      onPointerEnter={preload}
      onFocus={preload}
      aria-label={label}
      aria-expanded={state === "open"}
      aria-controls="terminal-window"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+Backquote"
      title={`${label} (Ctrl+\`)`}
      size="icon"
    >
      <span className="relative grid place-items-center">
        <Terminal className="size-5" aria-hidden="true" />
        {state !== "closed" ? (
          <span aria-hidden="true" className="absolute -right-1 -top-1 size-1.5 rounded-full bg-primary ring-2 ring-background" />
        ) : null}
      </span>
    </Button>
  );
}
