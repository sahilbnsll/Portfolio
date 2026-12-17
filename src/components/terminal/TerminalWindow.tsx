"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { AnimatePresence, m, type Variants } from "motion/react";
import { Terminal as TerminalIcon } from "lucide-react";
import { useTerminal } from "@/contexts/TerminalContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { promptDir } from "@/lib/terminal/fs";
const EASE_OUT_STRONG = [0.16, 1, 0.3, 1] as const;
const EASE_MOVE = [0.65, 0, 0.35, 1] as const;
import { OutputList, Prompt } from "./TerminalOutput";
import { TrafficLights } from "./TrafficLights";
import { useTerminalSession } from "./useTerminalSession";

/**
 * The terminal as a macOS window, inked like a manga panel (heavy frame, hard orange shadow,
 * screentone behind the text): it rises from the bottom of the screen, the traffic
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
  const { state, maximized, close, minimize, toggleMaximize, open, queued, takeQueued } = useTerminal();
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
          if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 80, behavior: reduced ? "auto" : "smooth" });
          else router.push(`/#${effect.id}`);
          minimizeSoon();
          break;
        }
        case "theme": {
          const next = effect.value === "toggle" ? (document.documentElement.classList.contains("dark") ? "light" : "dark") : effect.value;
          setTheme(next);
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

  // A command sent from the page (a "try it" chip): skip the intro, then run it as if typed.
  useEffect(() => {
    if (state !== "open" || !queued) return;
    if (!ready) {
      session.skipIntro();
      return;
    }
    if (busy) return;
    takeQueued();
    stickRef.current = true;
    void session.submit(queued);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, queued, ready, busy]);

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

  // ── Stay in the part of the page you can see ──────────────────────────────
  // Phones: sit above the on-screen keyboard (--kb). Everywhere: when the page is pinch-zoomed, a
  // fixed element is pinned to the whole page, not to the zoomed-in view, so scrolling slid the
  // window down and out of sight. The --vv-* gaps keep it inside the visible part.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv || state === "closed") return;
    const root = document.documentElement;
    const vars = ["--kb", "--vv-l", "--vv-r", "--vv-b", "--vv-w", "--vv-h"];
    const update = () => {
      // clientWidth/Height: the area fixed elements are placed in (without the scrollbar)
      const below = Math.max(0, root.clientHeight - vv.height - vv.offsetTop);
      const px = (n: number) => `${Math.round(n)}px`;
      root.style.setProperty("--kb", touch && below > 80 ? px(below) : "0px");
      root.style.setProperty("--vv-l", px(Math.max(0, vv.offsetLeft)));
      root.style.setProperty("--vv-r", px(Math.max(0, root.clientWidth - vv.width - vv.offsetLeft)));
      root.style.setProperty("--vv-b", px(below));
      root.style.setProperty("--vv-w", px(vv.width));
      root.style.setProperty("--vv-h", px(vv.height));
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      for (const v of vars) root.style.removeProperty(v);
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
        className="fixed inset-0 z-[890] touch-none bg-black/35 backdrop-blur-[3px] transition-opacity duration-standard ease-enter data-[show=false]:pointer-events-none data-[show=false]:opacity-0"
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
          "group/win fixed inset-x-0 z-[900] mx-auto flex flex-col overflow-hidden border-2 border-[#0b0a09] bg-term text-term-fg shadow-e3 outline-none",
          "transition-[width,height,bottom,border-radius] duration-emphasized ease-enter",
          // Phone: a bottom sheet that stops above the keyboard.
          "bottom-[var(--kb,0px)] h-[min(78dvh,40rem)] max-h-[calc(100dvh-var(--kb,0px)-0.75rem)] w-full rounded-t-lg border-b-0",
          "data-[maximized=true]:h-[calc(100dvh-var(--kb,0px))] data-[maximized=true]:max-h-none data-[maximized=true]:rounded-none",
          // Desktop: a window floating at the bottom centre of what you can see, or nearly full screen.
          "md:left-[var(--vv-l,0px)] md:right-[var(--vv-r,0px)] md:bottom-[calc(1.25rem+var(--vv-b,0px))]",
          "md:h-[min(34rem,calc(var(--vv-h,100dvh)*0.72))] md:max-h-none md:w-[min(60rem,calc(var(--vv-w,100vw)-2.5rem))] md:rounded-md md:border-b-2",
          // Inked like a comic panel on desktop: a heavy frame and a hard orange shadow, in both themes.
          "md:shadow-[8px_8px_0_#fb923c] md:data-[maximized=true]:shadow-[6px_6px_0_#fb923c]",
          "md:data-[maximized=true]:bottom-[calc(0.75rem+var(--vv-b,0px))] md:data-[maximized=true]:h-[calc(var(--vv-h,100dvh)-1.5rem)] md:data-[maximized=true]:w-[calc(var(--vv-w,100vw)-1.5rem)] md:data-[maximized=true]:rounded-md",
        ].join(" ")}
      >
        {/* Title bar */}
        <div
          onDoubleClick={(e) => !(e.target as HTMLElement).closest("button") && toggleMaximize()}
          className="relative grid h-11 shrink-0 select-none grid-cols-[1fr_auto_1fr] items-center border-b-2 border-[#0b0a09] bg-term-chrome px-2.5"
        >
          {/* halftone across the bar, thinning toward the middle */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(var(--term-accent)/0.22)_1px,transparent_1.5px)] bg-[length:6px_6px] [mask-image:linear-gradient(90deg,#000,transparent_35%,transparent_65%,#000)]" />
          <div className="relative">
            <TrafficLights maximized={maximized} onClose={close} onMinimize={minimize} onMaximize={toggleMaximize} />
          </div>
          <p className="relative flex min-w-0 justify-center px-2">
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate border-2 border-[#0b0a09] bg-[#f4efe4] px-2 py-0.5 font-mono text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-[#15171a] shadow-[2px_2px_0_#fb923c]">
              <TerminalIcon aria-hidden="true" className="size-3 shrink-0" strokeWidth={2.5} />
              <span className="truncate">sahil — {promptDir(cwd)} — zsh</span>
            </span>
          </p>
          <span aria-hidden="true" className="relative hidden justify-self-end font-mono text-[0.62rem] uppercase tracking-[0.14em] text-term-muted sm:block">
            Esc to close
          </span>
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
          className="term-tone min-h-0 flex-1 cursor-text overflow-y-auto overscroll-contain px-4 py-4 font-mono text-sm leading-relaxed [@media(pointer:coarse)]:text-sm"
        >
          <OutputList entries={entries} />

          {busy ? (
            <div className="flex items-center gap-2 text-term-muted" role="status">
              <span aria-hidden="true" className="inline-block size-3 animate-spin rounded-full border-2 border-term-line border-t-term-accent" />
              <span>{busy}…</span>
            </div>
          ) : null}

          <form onSubmit={submit} className="flex items-baseline gap-x-2" aria-label="Terminal prompt">
            <Prompt cwd={cwd} />
            {typing !== null ? (
              // The auto-typed intro: shown, not announced character by character.
              <span aria-hidden="true" className="text-term-fg">
                {typing}
                <span className="term-cursor ml-px inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-term-accent" />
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
          className="flex shrink-0 items-center gap-2 overflow-x-auto border-t-2 border-[#0b0a09] bg-term-chrome px-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
              className="touch-target shrink-0 rounded-[4px] border-2 border-[#0b0a09] bg-term-key px-2.5 py-1 font-mono text-[0.72rem] text-term-fg-2 shadow-[2px_2px_0_#0b0a09] transition-[background-color,color,transform,box-shadow] duration-quick ease-enter hover:-translate-x-px hover:-translate-y-px hover:bg-term-accent hover:text-[#15171a] hover:shadow-[3px_3px_0_#0b0a09] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-term-info active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:pointer-events-none disabled:opacity-40"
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
            className="fixed bottom-[calc(1rem+var(--kb,0px))] md:bottom-[calc(1rem+var(--vv-b,0px))] left-1/2 z-[900] flex -translate-x-1/2 items-center gap-2 rounded-md border-2 border-[#0b0a09] bg-term px-3.5 py-2 font-mono text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-term-fg shadow-[4px_4px_0_#fb923c] outline-none transition-[color,box-shadow] duration-quick hover:text-term-accent hover:shadow-[5px_5px_0_#fb923c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-term-info"
          >
            <span aria-hidden="true" className="flex gap-1">
              <span className="size-2.5 rounded-full border-[1.5px] border-[#0b0a09] bg-[#ff5f57]" />
              <span className="size-2.5 rounded-full border-[1.5px] border-[#0b0a09] bg-[#febc2e]" />
              <span className="size-2.5 rounded-full border-[1.5px] border-[#0b0a09] bg-[#28c840]" />
            </span>
            terminal
          </m.button>
        ) : null}
      </AnimatePresence>
    </>
  );
}
