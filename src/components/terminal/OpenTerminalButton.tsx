"use client";

import { SquareTerminal } from "lucide-react";
import { useTerminal } from "@/contexts/TerminalContext";

/** Opens the site's one terminal window (the same one as the header button and Ctrl+`). */
export default function OpenTerminalButton({ className = "" }: { className?: string }) {
  const { open, preload, state } = useTerminal();
  return (
    <button
      type="button"
      className={`btn-primary ${className}`}
      onClick={open}
      onPointerEnter={preload}
      onFocus={preload}
      aria-expanded={state === "open"}
      aria-controls="terminal-window"
    >
      <SquareTerminal className="size-4" aria-hidden />
      Open terminal
    </button>
  );
}
