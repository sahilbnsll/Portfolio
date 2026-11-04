"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { AnimatePresence, m, type Variants } from "framer-motion";
import { Terminal as TerminalIcon } from "lucide-react";
import { useTerminal } from "@/contexts/TerminalContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { promptDir } from "@/lib/terminal/fs";
import { switchTheme } from "@/lib/theme";
import { scrollTopFor } from "@/lib/intro";
import { EASE_MOVE, EASE_OUT_STRONG } from "@/lib/motion";
import { OutputList, Prompt } from "./TerminalOutput";
import { TrafficLights } from "./TrafficLights";
import { useTerminalSession } from "./useTerminalSession";

/**
 * The terminal as a macOS window: it rises from the bottom of the screen, the traffic
 * lights close (hide), minimize (shrink into a chip at the bottom) and enter/exit full
 * screen, and the title bar double-clicks to zoom. Desktop: a window centred at the bottom.
 * Phones: a bottom sheet, with a scrim, that follows the on-screen keyboard.
 *
 * The session (scrollback, history, directory) lives as long as the page: closing hides.
 */

const WINDOW: Variants = {
  // Slides in from below the screen; the exit is quicker than the entrance.
  closed: { opacity: 0, y: "104%", scale: 0.985, rotateX: 16, transition: { duration: 0.24, ease: [0.4, 0, 1, 1] }, transitionEnd: { visibility: "hidden" } },
  open: { opacity: 1, y: 0, scale: 1, rotateX: 0, visibility: "visible", transition: { duration: 0.42, ease: EASE_OUT_STRONG } },
  // Folds toward the chip at the bottom centre, like macOS minimizing into the Dock.
  minimized: { opacity: 0, y: "34%", scale: 0.16, rotateX: 48, transition: { duration: 0.4, ease: EASE_MOVE }, transitionEnd: { visibility: "hidden" } },
};

/** Run with one tap: no typing needed on a phone. */
const CHIPS = ["help", "neofetch", "ls", "tree -L 1", "route argocd", "blog", "contact", "theme toggle", "clear"];

export default function TerminalWindow() {
  const { state, maximized, close, minimize, toggleMaximize, open } = useTerminal();
  const router = useRouter();
  const { setTheme } = useTheme();
  const reduced = usePrefersReducedMotion();
  const phone = useMediaQuery("(max-width: 767px)");
  const touch = useMediaQuery("(pointer: coarse)");

  const [draft, setDraft] = useState("");
  const [active, setActive] = useState(true);
  const windowRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const stickRef = useRef(true);

  const minimizeSoon = useCallback(() => window.setTimeout(minimize, reduced ? 0 : 450), [minimize, reduced]);

  const onEffect = useCallback(
    (effect: Parameters<Parameters<typeof useTerminalSession>[0]["onEffect"]>[0]) => {
      switch (effect.type) {
        case "navigate":
          router.push(effect.path);
          minimizeSoon();
          break;
        case "scroll": {
          const el = document.getElementById(effect.id);
          if (el) window.scrollTo({ top: scrollTopFor(el), behavior: reduced ? "auto" : "smooth" });
          else router.push(`/#${effect.id}`);
          minimizeSoon();
          break;
        }
        case "theme": {
          const next = effect.value === "toggle" ? (document.documentElement.classList.contains("dark") ? "light" : "dark") : effect.value;
          switchTheme(next, setTheme, { animate: !reduced });
          break;
        }
        case "close":
          close();
          break;
      }
    },
    [close, minimizeSoon, reduced, router, setTheme],
  );

  const session = useTerminalSession({ reducedMotion: reduced, onEffect });
  const { entries, busy, typing, ready, cwd } = session;

  // ── Open: play the intro once, and put the cursor in the prompt ────────────
  useEffect(() => {
    if (state !== "open") return;
    void session.playIntro();
    // Phones: do not pop the keyboard open over the sheet; the first tap does.
    const id = window.requestAnimationFrame(() => (touch ? windowRef.current : inputRef.current)?.focus({ preventScroll: true }));
    return () => window.cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, touch]);

  // The prompt is replaced by the typed intro while it plays; put the cursor back after.
  useEffect(() => {
    if (state !== "open" || !ready) return;
    if (!touch) inputRef.current?.focus({ preventScroll: true });
    // The first focus can land before the window is visible; on a phone take it once ready unless focus is already inside.
    else if (!(document.activeElement instanceof HTMLInputElement) && !windowRef.current?.contains(document.activeElement)) windowRef.current?.focus({ preventScroll: true });
  }, [state, ready, touch]);

  // ── Keep the newest line in view, unless you have scrolled up to read ──────
  useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [entries, busy, typing, draft]);

  // ── Phones: sit above the on-screen keyboard ───────────────────────────────
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv || !touch || state !== "open") return;
    const root = document.documentElement;
    const update = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      root.style.setProperty("--kb", kb > 80 ? `${Math.round(kb)}px` : "0px");
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      root.style.removeProperty("--kb");
    };
  }, [touch, state]);

  const submit = useCallback(
    (e?: FormEvent) => {
      e?.preventDefault();
      const line = draft;
      setDraft("");
      stickRef.current = true;
      void session.submit(line);
    },
    [draft, session],
  );

  const onInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    // During the auto-typed intro, any key skips it (and is not typed).
    if (session.skipIntro()) {
      e.preventDefault();
      return;
    }
    const ctrl = e.ctrlKey && !e.metaKey && !e.altKey;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      setDraft((d) => session.recall(e.key === "ArrowUp" ? -1 : 1, d));
    } else if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      setDraft((d) => session.tab(d));
    } else if (ctrl && e.key.toLowerCase() === "l") {
      e.preventDefault();
      session.clear();
    } else if (ctrl && e.key.toLowerCase() === "c" && inputRef.current?.selectionStart === inputRef.current?.selectionEnd) {
      e.preventDefault();
      session.interrupt(draft);
      setDraft("");
    } else if (ctrl && e.key.toLowerCase() === "u") {
      e.preventDefault();
      setDraft("");
    }
  };

  const onWindowKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };

  const showScrim = state === "open" && (maximized || phone);

  return (
    <>
      {/* Phones and full screen: dims the page; tapping it minimizes. */}
      <div
        aria-hidden="true"
        data-show={showScrim}
        onClick={minimize}
        className="fixed inset-0 z-[890] touch-none bg-black/45 transition-opacity duration-standard ease-enter data-[show=false]:pointer-events-none data-[show=false]:opacity-0"
      />

      <m.div
        ref={windowRef}
        id="terminal-window"
        role="dialog"
        aria-label="Terminal"
        aria-modal="false"
        tabIndex={-1}
        variants={WINDOW}
        initial="closed"
        animate={state}
        // transformPerspective gives the open/close/minimise their depth; data-tilt leans it toward the pointer
        style={{ transformOrigin: "50% 100%", transformPerspective: 1400 }}
        data-tilt="1"
        data-state={state}
        data-maximized={maximized}
        data-active={active}
        data-ready={ready}
        onKeyDown={onWindowKeyDown}
        onFocus={() => setActive(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setActive(false)}
        className={[
          "group/win fixed inset-x-0 z-[900] mx-auto flex flex-col overflow-hidden border border-term-line bg-term text-term-fg shadow-e3 outline-none",
          "transition-[width,height,bottom,border-radius] duration-emphasized ease-enter",
          // Phone: a bottom sheet that stops above the keyboard.
          "bottom-[var(--kb,0px)] h-[min(78dvh,40rem)] max-h-[calc(100dvh-var(--kb,0px)-0.75rem)] w-full rounded-t-2xl border-b-0",
          "data-[maximized=true]:h-[calc(100dvh-var(--kb,0px))] data-[maximized=true]:max-h-none data-[maximized=true]:rounded-none",
          // Desktop: a window floating at the bottom centre, or nearly full screen.
          "md:bottom-4 md:h-[min(34rem,72dvh)] md:max-h-none md:w-[min(60rem,calc(100vw-2rem))] md:rounded-xl md:border-b",
          "md:data-[maximized=true]:bottom-3 md:data-[maximized=true]:h-[calc(100dvh-1.5rem)] md:data-[maximized=true]:w-[calc(100vw-1.5rem)] md:data-[maximized=true]:rounded-xl",
        ].join(" ")}
      >
        {/* Title bar */}
        <div
          onDoubleClick={(e) => !(e.target as HTMLElement).closest("button") && toggleMaximize()}
          className="grid h-9 shrink-0 select-none grid-cols-[auto_1fr_auto] items-center border-b border-term-line bg-term-chrome px-2"
        >
          <TrafficLights maximized={maximized} onClose={close} onMinimize={minimize} onMaximize={toggleMaximize} />
          <p className="flex min-w-0 items-center justify-center gap-1.5 truncate px-2 text-micro text-term-muted">
            <TerminalIcon aria-hidden="true" className="size-3 shrink-0" />
            <span className="truncate">sahil — {promptDir(cwd)} — zsh</span>
          </p>
          <span aria-hidden="true" className="w-[4.5rem]" />
        </div>

        {/* Scrollback and prompt */}
        <div
          ref={scrollerRef}
          role="log"
          aria-label="Terminal output"
          onScroll={(e) => {
            const el = e.currentTarget;
            stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
          }}
          onClick={(e) => {
            if (window.getSelection()?.toString() || (e.target as HTMLElement).closest("a,button")) return;
            inputRef.current?.focus({ preventScroll: true });
          }}
          className="min-h-0 flex-1 cursor-text overflow-y-auto overscroll-contain px-3 py-3 font-mono text-small leading-relaxed [@media(pointer:coarse)]:text-ui"
        >
          <OutputList entries={entries} />

          {busy ? (
            <div className="flex items-center gap-2 text-term-muted" role="status">
              <span aria-hidden="true" className="inline-block size-3 animate-spin rounded-full border border-term-line border-t-term-fg-2" />
              <span>{busy}…</span>
            </div>
          ) : null}

          <form onSubmit={submit} className="flex items-baseline gap-x-2" aria-label="Terminal prompt">
            <Prompt cwd={cwd} />
            {typing !== null ? (
              // The auto-typed intro: shown, not announced character by character.
              <span aria-hidden="true" className="text-term-fg">
                {typing}
                <span className="term-cursor ml-px inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-term-fg" />
              </span>
            ) : (
              <input
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onInputKeyDown}
                readOnly={!!busy}
                aria-busy={!!busy}
                aria-label="Terminal command input"
                data-slot="terminal-input"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="send"
                className="min-w-0 flex-1 bg-transparent p-0 text-term-fg caret-term-accent outline-none"
              />
            )}
          </form>
        </div>

        {/* One-tap commands */}
        <div
          role="group"
          aria-label="Quick commands"
          className="flex shrink-0 gap-1.5 overflow-x-auto border-t border-term-line bg-term-chrome px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              disabled={!!busy || !ready}
              onClick={() => {
                stickRef.current = true;
                void session.submit(c);
                if (!touch) inputRef.current?.focus({ preventScroll: true });
              }}
              className="touch-target shrink-0 rounded-md border border-term-line bg-term-key px-2 py-1 font-mono text-micro text-term-fg-2 transition-[border-color,color,transform] duration-quick ease-enter hover:border-term-accent/40 hover:text-term-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-term-info active:scale-[0.97] disabled:opacity-40"
            >
              {c}
            </button>
          ))}
        </div>
      </m.div>

      {/* Minimized: a chip where the window folded to. */}
      <AnimatePresence>
        {state === "minimized" ? (
          <m.button
            type="button"
            onClick={open}
            aria-label="Restore terminal"
            initial={{ opacity: 0, y: 14, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: 0.16, duration: 0.28, ease: EASE_OUT_STRONG } }}
            exit={{ opacity: 0, y: 14, scale: 0.9, transition: { duration: 0.16 } }}
            className="fixed bottom-[calc(1rem+var(--kb,0px))] left-1/2 z-[900] flex -translate-x-1/2 items-center gap-2 rounded-full border border-term-line bg-term px-3.5 py-2 font-mono text-micro text-term-fg-2 shadow-e3 outline-none transition-colors duration-quick hover:text-term-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-term-info"
          >
            <span aria-hidden="true" className="flex gap-1">
              <span className="size-2 rounded-full bg-[#ff5f57]" />
              <span className="size-2 rounded-full bg-[#febc2e]" />
              <span className="size-2 rounded-full bg-[#28c840]" />
            </span>
            terminal
          </m.button>
        ) : null}
      </AnimatePresence>
    </>
  );
}
