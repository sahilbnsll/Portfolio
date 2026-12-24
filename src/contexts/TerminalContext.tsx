"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { countOnce } from "@/lib/count";

/**
 * The terminal window's state, shared by the header button, the home-page launcher, the
 * chat assistant and the keyboard shortcut. The window itself (src/components/terminal/)
 * loads on first use, so none of it is in the initial bundle.
 *
 *   closed     hidden; the session (scrollback, history) is kept until the page is left
 *   open       the window
 *   minimized  shrunk into a chip at the bottom of the screen
 */
export type TerminalState = "closed" | "open" | "minimized";

interface TerminalContextValue {
  state: TerminalState;
  maximized: boolean;
  /** True once the window has been opened (it is mounted from then on). */
  everOpened: boolean;
  open: () => void;
  close: () => void;
  minimize: () => void;
  toggle: () => void;
  toggleMaximize: () => void;
  /** Starts fetching the window's code (call on hover/focus of anything that opens it). */
  preload: () => void;
  /** A command waiting to run once the window is ready (set by `run`). */
  queued: string | null;
  /** Opens the window and runs a command in it, skipping the intro. */
  run: (command: string) => void;
  /** The window took the queued command. */
  takeQueued: () => void;
}

const noop = () => {};
const TerminalContext = createContext<TerminalContextValue>({
  state: "closed",
  maximized: false,
  everOpened: false,
  open: noop,
  close: noop,
  minimize: noop,
  toggle: noop,
  toggleMaximize: noop,
  preload: noop,
  queued: null,
  run: noop,
  takeQueued: noop,
});

export const useTerminal = () => useContext(TerminalContext);

/** The element focus returns to when the window closes or minimizes. */
const TRIGGER_ID = "terminal-toggle";

export function TerminalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TerminalState>("closed");
  const [maximized, setMaximized] = useState(false);
  const [everOpened, setEverOpened] = useState(false);
  const [queued, setQueued] = useState<string | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const rememberFocus = () => {
    const el = document.activeElement;
    // Not when focus is already inside the window (restoring from minimized).
    if (el instanceof HTMLElement && el !== document.body && !el.closest("#terminal-window")) lastFocus.current = el;
  };
  const restoreFocus = () => {
    const target = lastFocus.current?.isConnected ? lastFocus.current : document.getElementById(TRIGGER_ID);
    // After the window has started hiding, so focus is not pulled back into it.
    window.requestAnimationFrame(() => target?.focus({ preventScroll: true }));
  };

  const open = useCallback(() => {
    if (stateRef.current !== "open") rememberFocus();
    countOnce("terminal-open");
    setEverOpened(true);
    setState("open");
  }, []);
  const close = useCallback(() => {
    if (stateRef.current === "closed") return;
    setState("closed");
    setMaximized(false);
    restoreFocus();
  }, []);
  const minimize = useCallback(() => {
    if (stateRef.current !== "open") return;
    setState("minimized");
    restoreFocus();
  }, []);
  const toggle = useCallback(() => (stateRef.current === "open" ? close() : open()), [close, open]);
  const toggleMaximize = useCallback(() => setMaximized((m) => !m), []);
  const preload = useCallback(() => void import("@/components/terminal/TerminalWindow"), []);
  const run = useCallback(
    (command: string) => {
      setQueued(command);
      open();
    },
    [open],
  );
  const takeQueued = useCallback(() => setQueued(null), []);

  // Ctrl+` (VS Code's shortcut) toggles the window from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Backquote" && e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  const value = useMemo(
    () => ({ state, maximized, everOpened, open, close, minimize, toggle, toggleMaximize, preload, queued, run, takeQueued }),
    [state, maximized, everOpened, open, close, minimize, toggle, toggleMaximize, preload, queued, run, takeQueued],
  );
  return <TerminalContext.Provider value={value}>{children}</TerminalContext.Provider>;
}
