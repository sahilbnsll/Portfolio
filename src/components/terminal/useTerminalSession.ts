"use client";

import { useCallback, useRef, useState } from "react";
import { complete } from "@/lib/terminal/complete";
import { HOME } from "@/lib/terminal/fs";
import { out } from "@/lib/terminal/lines";
import { INTRO_COMMAND, execute } from "@/lib/terminal/shell";
import type { Effect, Env, Runtime, TLine } from "@/lib/terminal/types";

/**
 * One shell session: scrollback, history, the working directory, simulated work, paced
 * output and the auto-typed intro. All command logic lives in the pure engine
 * (src/lib/terminal); this hook only schedules it and keeps the UI state.
 */

export type EntryBody = { kind: "input"; text: string; cwd: string } | { kind: "line"; line: TLine };
export type Entry = { id: number } & EntryBody;

const MAX_ENTRIES = 1500;
const KEEP_ENTRIES = 1200;

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const id = window.setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        window.clearTimeout(id);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });

const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

function runtime(): Runtime {
  return {
    theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
    viewport: { width: window.innerWidth, height: window.innerHeight },
    locale: navigator.language,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    uptimeMs: performance.now(),
    now: new Date(),
    commit: { sha: process.env.NEXT_PUBLIC_COMMIT_SHA || undefined, ref: process.env.NEXT_PUBLIC_COMMIT_REF || undefined },
  };
}

/** `Thu Oct  8 11:20:00`, as macOS prints it in "Last login". */
function loginStamp(d: Date): string {
  const day = d.toLocaleDateString("en-US", { weekday: "short" });
  const mon = d.toLocaleDateString("en-US", { month: "short" });
  const date = String(d.getDate()).padStart(2, " ");
  const time = d.toLocaleTimeString("en-GB", { hour12: false });
  return `${day} ${mon} ${date} ${time}`;
}

export function useTerminalSession({
  reducedMotion,
  onEffect,
}: {
  reducedMotion: boolean;
  /** Effects the UI performs (navigate, scroll, theme, close); `clear` is handled here. */
  onEffect: (effect: Exclude<Effect, { type: "clear" }>) => void;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [cwd, setCwd] = useState(HOME);
  const [busy, setBusy] = useState<string | null>(null);
  const [typing, setTyping] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const cwdRef = useRef(HOME);
  const idRef = useRef(0);
  const busyRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const historyRef = useRef<string[]>([]);
  const histIdxRef = useRef(0);
  const savedDraftRef = useRef("");
  const lastTabRef = useRef<string | null>(null);
  const intro = useRef({ started: false, active: false, skip: false, abort: null as AbortController | null });
  const onEffectRef = useRef(onEffect);
  onEffectRef.current = onEffect;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  const push = useCallback((items: EntryBody[]) => {
    if (!items.length) return;
    setEntries((prev) => {
      const next = [...prev, ...items.map((it) => ({ ...it, id: idRef.current++ }) as Entry)];
      return next.length > MAX_ENTRIES ? next.slice(-KEEP_ENTRIES) : next;
    });
  }, []);

  const env = useCallback((): Env => ({ cwd: cwdRef.current, history: [...historyRef.current], runtime: runtime() }), []);

  const reveal = useCallback(
    async (lines: TLine[], instant: boolean, signal: AbortSignal) => {
      const items = lines.map((line) => ({ kind: "line" as const, line }));
      if (instant || items.length <= 4) return push(items);
      // Long output arrives in a few quick bursts (about a third of a second at most).
      const size = Math.ceil(items.length / 16);
      for (let i = 0; i < items.length; i += size) {
        push(items.slice(i, i + size));
        await sleep(20, signal);
      }
    },
    [push],
  );

  const submit = useCallback(
    async (raw: string, opts?: { instant?: boolean }) => {
      if (busyRef.current) return;
      const ac = new AbortController();
      abortRef.current = ac;
      busyRef.current = true;
      push([{ kind: "input", text: raw, cwd: cwdRef.current }]);

      const trimmed = raw.trim();
      const history = historyRef.current;
      if (trimmed && history[history.length - 1] !== trimmed) history.push(trimmed);
      histIdxRef.current = history.length;
      savedDraftRef.current = "";

      try {
        const result = execute(raw, env());
        const instant = opts?.instant || reducedRef.current;
        if (result.busyMs && !instant) {
          setBusy(result.busyLabel ?? "working");
          await sleep(result.busyMs, ac.signal);
          setBusy(null);
        }
        for (const effect of result.effects ?? []) {
          if (effect.type === "clear") setEntries([]);
          else onEffectRef.current(effect);
        }
        if (result.cwd) {
          cwdRef.current = result.cwd;
          setCwd(result.cwd);
        }
        await reveal(result.lines, instant, ac.signal);
      } catch (e) {
        if (!isAbort(e)) push([{ kind: "line", line: out("zsh: internal error", "error") }]);
      } finally {
        setBusy(null);
        busyRef.current = false;
      }
    },
    [env, push, reveal],
  );

  /** Ctrl+C: stop what is running, or abandon the line being typed. */
  const interrupt = useCallback(
    (draft: string) => {
      if (busyRef.current) {
        abortRef.current?.abort();
        push([{ kind: "line", line: out("^C", "muted") }]);
      } else {
        push([{ kind: "input", text: `${draft}^C`, cwd: cwdRef.current }]);
      }
    },
    [push],
  );

  /** ↑ / ↓: walk through earlier commands; the line being typed is restored at the end. */
  const recall = useCallback((dir: -1 | 1, draft: string): string => {
    const h = historyRef.current;
    if (!h.length) return draft;
    if (dir < 0 && histIdxRef.current === h.length) savedDraftRef.current = draft;
    histIdxRef.current = Math.min(h.length, Math.max(0, histIdxRef.current + dir));
    return histIdxRef.current === h.length ? savedDraftRef.current : h[histIdxRef.current];
  }, []);

  /** Tab: complete as far as is unambiguous; list the choices when it is not. */
  const tab = useCallback(
    (draft: string): string => {
      const c = complete(draft, env());
      if (c.options.length > 1 && (c.value === draft || lastTabRef.current === draft)) {
        push([
          { kind: "input", text: draft, cwd: cwdRef.current },
          { kind: "line", line: out(c.options.join("   "), "info") },
        ]);
      }
      lastTabRef.current = c.options.length > 1 ? c.value : null;
      return c.value;
    },
    [env, push],
  );

  const clear = useCallback(() => setEntries([]), []);

  /**
   * The first time the window opens: a macOS "Last login" line, then `neofetch` typed out
   * and run. Any key or tap skips the typing. Plays once per page visit.
   */
  const playIntro = useCallback(async () => {
    const s = intro.current;
    if (s.started) return;
    s.started = true;
    s.active = true;
    push([{ kind: "line", line: out(`Last login: ${loginStamp(new Date())} on ttys001`, "muted") }]);
    s.abort = new AbortController();
    try {
      if (!reducedRef.current) {
        for (let i = 0; i < INTRO_COMMAND.length && !s.skip; i++) {
          setTyping(INTRO_COMMAND.slice(0, i + 1));
          const ch = INTRO_COMMAND[i];
          await sleep(28 + Math.random() * 28 + (ch === " " ? 14 : "/-.".includes(ch) ? 10 : 0), s.abort.signal);
        }
        if (!s.skip) await sleep(220, s.abort.signal); // a beat before Enter
      }
    } catch (e) {
      if (!isAbort(e)) throw e;
    }
    setTyping(null);
    await submit(INTRO_COMMAND, { instant: s.skip || reducedRef.current });
    s.active = false;
    setReady(true);
  }, [push, submit]);

  const skipIntro = useCallback(() => {
    const s = intro.current;
    if (!s.active) return false;
    s.skip = true;
    s.abort?.abort();
    return true;
  }, []);

  return { entries, cwd, busy, typing, ready, submit, interrupt, recall, tab, clear, playIntro, skipIntro, introActive: () => intro.current.active };
}
