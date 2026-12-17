"use client";

import { useTerminal } from "@/contexts/TerminalContext";

/** A few real commands, one tap each: opens the site's terminal and runs it there. */
export default function TryCommands({ commands, className = "" }: { commands: string[]; className?: string }) {
  const { run, preload } = useTerminal();
  return (
    <div role="group" aria-label="Try a command" className={`ch-try ${className}`}>
      <span className="ch-try-label">or try one:</span>
      {commands.map((c) => (
        <button
          key={c}
          type="button"
          className="ch-try-cmd"
          onClick={() => run(c)}
          onPointerEnter={preload}
          onFocus={preload}
          aria-label={`Run ${c} in the terminal`}
        >
          <span aria-hidden className="ch-try-prompt">$</span> {c}
        </button>
      ))}
    </div>
  );
}
