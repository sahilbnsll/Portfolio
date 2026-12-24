"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, BellRing, RotateCcw } from "lucide-react";
import CopyButton from "@/components/tools/CopyButton";
import { OutputList, Prompt } from "@/components/terminal/TerminalOutput";
import type { Entry, EntryBody } from "@/components/terminal/useTerminalSession";
import {
  ALERT_MS,
  available,
  clock,
  INTRO,
  MAX_MINUTES,
  newGame,
  now,
  play,
  REAL_MINUTES,
  score,
  shareText,
  type Game,
  type Move,
} from "@/lib/oncall";
import { HOME } from "@/lib/terminal/fs";
import { count } from "@/lib/count";
import { beaten } from "@/lib/usage";
import { play as sound } from "@/lib/sfx";
import { cn } from "@/lib/utils";
import Graph from "./Graph";

const BEST = "on-call-best";
const CWD = `${HOME}/on-call`;
type Best = { grade: string; total: number; minute: number };

const GROUPS: { kind: Move["kind"]; title: string }[] = [
  { kind: "look", title: "Look" },
  { kind: "act", title: "Change something" },
  { kind: "tell", title: "Tell and decide" },
];

function readBest(): Best | null {
  try {
    const b = JSON.parse(localStorage.getItem(BEST) ?? "null") as Partial<Best> | null;
    return b && typeof b.total === "number" && typeof b.minute === "number" && /^[SABCD]$/.test(b.grade ?? "") ? (b as Best) : null;
  } catch {
    return null;
  }
}

/** Incident #001, playable. The rules are in src/lib/oncall.ts; this draws them. */
export default function OnCall({ realFix, url }: { realFix: string[]; url: string }) {
  const [game, setGame] = useState<Game | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState("");
  const [best, setBest] = useState<Best | null>(null);
  const [record, setRecord] = useState(false);
  const ids = useRef(0);
  const typed = useRef<{ list: string[]; at: number }>({ list: [], at: 0 });
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLHeadingElement>(null);

  useEffect(() => setBest(readBest()), []);

  const add = useCallback((more: EntryBody[], fresh = false) => {
    const next = more.map((e) => ({ ...e, id: ids.current++ }) as Entry);
    setEntries((old) => (fresh ? next : [...old, ...next]));
  }, []);

  useLayoutEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [entries]);

  const start = () => {
    setGame(newGame());
    setRecord(false);
    typed.current = { list: [], at: 0 };
    add(
      INTRO.map((line) => ({ kind: "line", line })),
      true,
    );
    sound("pop");
    count("oncall-start");
    requestAnimationFrame(() => {
      board.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      // a phone's keyboard would cover the graphs: there, the buttons are the way in
      if (matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
      else board.current?.focus({ preventScroll: true });
    });
  };

  const run = (line: string) => {
    if (!game || !line.trim()) return;
    typed.current.list.push(line);
    typed.current.at = typed.current.list.length;
    if (/^clear$/i.test(line.trim())) return add([], true);
    const turn = play(game, line);
    add([{ kind: "input", text: line, cwd: CWD }, ...turn.lines.map((l) => ({ kind: "line" as const, line: l }))]);
    setGame(turn.game);
    if (turn.game.end && !game.end) {
      const s = score(turn.game);
      const old = readBest();
      if (turn.game.end === "resolved" && (!old || s.total > old.total)) {
        const b = { grade: s.grade, total: s.total, minute: turn.game.minute };
        try {
          localStorage.setItem(BEST, JSON.stringify(b));
        } catch {
          // private mode: the result still shows
        }
        setBest(b);
        setRecord(Boolean(old));
      }
      sound("download");
      count("oncall-end");
      count(`oncall-rank-${s.grade}`);
      requestAnimationFrame(() => {
        result.current?.focus({ preventScroll: true });
        result.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(draft);
    setDraft("");
  };
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    const h = typed.current;
    h.at = Math.min(h.list.length, Math.max(0, h.at + (e.key === "ArrowUp" ? -1 : 1)));
    setDraft(h.list[h.at] ?? "");
  };

  if (!game) return <Pager best={best} onAnswer={start} />;

  const n = now(game);
  const moves = available(game);
  return (
    <div ref={board} tabIndex={-1} className="scroll-mt-20 outline-none">
      {/* the wall of graphs: on a phone it stays in view above the terminal and the buttons */}
      <div className="sticky top-16 z-20 lg:static">
        <div className="manga-sheet !gap-1 !p-1 sm:!gap-2 sm:!p-2">
          <div className="manga-cell flex items-center justify-between gap-3 !bg-panel px-3 py-1.5 sm:px-4 sm:py-2.5">
            <p className="font-mono text-sm font-bold tabular-nums sm:text-base">
              {clock(game.minute)}{" "}
              <span className="font-medium text-ink-2">
                · minute {game.minute} of {MAX_MINUTES}
              </span>
            </p>
            <p className={cn("px-2 py-0.5 text-xs font-bold sm:text-sm", n.latency > ALERT_MS ? "bg-accent text-accent-ink" : "bg-ink text-paper")}>
              {n.latency > ALERT_MS ? "Alert firing" : "Alert clear"}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1 sm:gap-2">
            <Graph
              label="API p99"
              unit="ms"
              field="latency"
              samples={game.samples}
              top={1000}
              limit={{ at: ALERT_MS, label: "alert" }}
              bad={n.latency > ALERT_MS}
            />
            <Graph label="DB connections" field="connections" samples={game.samples} top={500} bad={n.connections > 400} />
            <Graph label="Files waiting" field="backlog" samples={game.samples} top={1500} bad={n.backlog > 300} />
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <section aria-label="Incident terminal" className="comic-panel flex h-[17rem] min-w-0 flex-col self-start bg-term text-term-fg sm:h-[32rem]">
          <div
            ref={log}
            role="log"
            aria-label="Terminal output"
            tabIndex={0}
            onClick={(e) => {
              if (window.getSelection()?.toString() || (e.target as HTMLElement).closest("a,button")) return;
              if (matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
            }}
            className="term-tone min-h-0 flex-1 overflow-y-auto px-4 py-4 font-mono text-sm leading-relaxed"
          >
            <OutputList entries={entries} />
          </div>
          <form
            onSubmit={submit}
            className="flex items-baseline gap-x-2 border-t-2 border-term-line px-4 py-3 font-mono text-sm focus-within:border-term-accent"
          >
            <Prompt cwd={CWD} />
            <input
              ref={input}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={keys}
              disabled={Boolean(game.end)}
              maxLength={200}
              aria-label="Incident command"
              placeholder={game.end ? "" : "help"}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="send"
              className="min-w-0 flex-1 bg-transparent text-base text-term-fg caret-term-accent outline-none placeholder:text-term-muted sm:text-sm"
            />
          </form>
        </section>

        {game.end ? (
          <Result game={game} refTitle={result} record={record} url={url} onAgain={start} />
        ) : (
          <div className="min-w-0 space-y-3 sm:space-y-6">
            {GROUPS.map((g) => (
              <section key={g.kind} aria-label={g.title}>
                <h2 className="text-sm font-bold">{g.title}</h2>
                <ul className="-mx-5 mt-1.5 flex gap-2 overflow-x-auto px-5 pb-1.5 pt-0.5 [scrollbar-width:none] sm:mx-0 sm:mt-2.5 sm:grid sm:grid-cols-3 sm:overflow-visible sm:p-0 lg:grid-cols-2 [&::-webkit-scrollbar]:hidden">
                  {moves
                    .filter((m) => m.kind === g.kind)
                    .map((m) => (
                      <li key={m.id} className="relative shrink-0">
                        <button
                          type="button"
                          onClick={() => run(m.cmd)}
                          className="press flex size-full min-h-11 items-center justify-between gap-2 rounded-md border-2 border-frame bg-paper px-3 py-1.5 text-left text-sm font-medium leading-tight hover:bg-panel max-sm:whitespace-nowrap"
                        >
                          {m.label}
                          <span className="shrink-0 font-mono text-xs text-ink-2">
                            {m.minutes ? `${m.minutes}m` : ""}
                            {m.minutes > 0 && <span className="sr-only"> on the clock</span>}
                          </span>
                        </button>
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      {game.end && <Compare game={game} realFix={realFix} />}
    </div>
  );
}

function Pager({ best, onAnswer }: { best: Best | null; onAnswer: () => void }) {
  return (
    <div className="manga-sheet lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="manga-cell isolate grid min-h-[22rem] place-items-center !bg-flood p-8 text-flood-ink">
        <span aria-hidden className="halftone absolute inset-0 -z-10" />
        <div className="w-full max-w-sm -rotate-2 border-2 border-[#15171a] bg-[#15171a] p-5 text-[#ece9e2] shadow-[8px_8px_0_rgb(21_23_26/0.35)]">
          <p className="flex items-center justify-between gap-3 text-sm font-semibold text-[#fb923c]">
            <span className="flex items-center gap-2">
              <BellRing aria-hidden className="size-4 motion-safe:animate-pulse" /> PagerDuty
            </span>
            <span className="font-mono">14:00</span>
          </p>
          <p className="mt-4 text-xl font-bold leading-snug">P1: API p99 latency above 500 ms</p>
          <p className="mt-2 text-sm text-[#cfcabf]">Merchants are onboarding. Uploads are backing up. You are primary.</p>
          <button type="button" onClick={onAnswer} className="btn mt-6 w-full bg-[#fb923c] text-[#15171a] hover:bg-[#fdba74] active:translate-y-0.5">
            Answer the page
          </button>
        </div>
      </div>
      <div className="manga-cell flex flex-col justify-center p-6 sm:p-10">
        <h2 className="display text-3xl">How it works</h2>
        <ul className="mt-5 space-y-3 leading-relaxed">
          <li>Read the graphs and logs, find the cause, and bring the API back.</li>
          <li>Type commands, or press the buttons. Both do the same thing.</li>
          <li>The clock moves only when you act, so take your time reading.</li>
          <li>You have 90 minutes on that clock. The real one took me about {REAL_MINUTES}.</li>
        </ul>
        {best && (
          <p className="mt-6 border-t-2 border-frame/15 pt-5 font-semibold">
            Your best: rank {best.grade}, {best.total} of 100, in {best.minute} minutes.
          </p>
        )}
      </div>
    </div>
  );
}

function Result({
  game,
  refTitle,
  record,
  url,
  onAgain,
}: {
  game: Game;
  refTitle: React.RefObject<HTMLHeadingElement | null>;
  record: boolean;
  url: string;
  onAgain: () => void;
}) {
  const s = score(game);
  // where this rank stands among everyone who has played, once enough have
  const [stand, setStand] = useState<ReturnType<typeof beaten>>(null);
  useEffect(() => {
    let gone = false;
    fetch("/api/ranks")
      .then((r) => (r.ok ? r.json() : {}))
      .then((t: Record<string, number>) => !gone && setStand(beaten(t, s.grade)))
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [s.grade]);
  return (
    <section aria-labelledby="oncall-result" className="min-w-0">
      <div className="flex items-end gap-5">
        <p aria-hidden className="sfx oncall-stamp text-8xl">
          {s.grade}
        </p>
        <h2 id="oncall-result" ref={refTitle} tabIndex={-1} className="text-lg font-bold leading-snug outline-none">
          <span className="sr-only">Rank {s.grade}. </span>
          {s.total} of 100
          {record && <span className="block text-sm text-accent">A new best</span>}
        </h2>
      </div>
      <p className="mt-5 leading-relaxed">{s.verdict}</p>
      {stand && (
        <p className="mt-3 font-semibold">
          {stand.pct > 0 ? `Better than ${stand.pct}% of the ${stand.players} people who finished.` : `${stand.players} people have finished this one.`}
        </p>
      )}
      <dl className="mt-5 divide-y divide-line border-y-2 border-frame">
        {s.parts.map((p) => (
          <div key={p.label} className="grid grid-cols-[1fr_auto] gap-x-4 py-2.5">
            <dt className="text-sm font-semibold">{p.label}</dt>
            <dd className="font-mono text-sm font-bold tabular-nums">
              {p.got}/{p.of}
            </dd>
            <dd className="col-span-2 text-sm text-ink-2">{p.why}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={onAgain} className="btn-primary">
          <RotateCcw aria-hidden className="size-4" /> Play again
        </button>
        <CopyButton text={() => shareText(game, url)}>Copy my result</CopyButton>
      </div>
    </section>
  );
}

function Compare({ game, realFix }: { game: Game; realFix: string[] }) {
  return (
    <section aria-labelledby="oncall-compare" className="mt-16">
      <h2 id="oncall-compare" className="display text-3xl">
        Your incident, and mine
      </h2>
      <div className="manga-sheet mt-6 md:grid-cols-2">
        <div className="manga-cell p-6 sm:p-8">
          <h3 className="font-bold">What you did</h3>
          <ol className="mt-4 space-y-2">
            {game.steps.map((s, i) => (
              <li key={i} className="grid grid-cols-[3.5rem_1fr] text-sm leading-relaxed">
                <span className="font-mono text-ink-2">{clock(s.t)}</span>
                <span className={s.kind === "act" ? "font-semibold" : undefined}>{s.label}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="manga-cell !bg-panel p-6 sm:p-8">
          <h3 className="font-bold">What I did</h3>
          <ol className="mt-4 space-y-2">
            {realFix.map((f, i) => (
              <li key={f} className="grid grid-cols-[2rem_1fr] text-sm leading-relaxed">
                <span className="font-mono text-ink-2">{i + 1}</span>
                <span>{f}</span>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-sm leading-relaxed">
            Latency went from 900 ms back to 120 ms, and 500 connections became 50. Then I made load testing with 500 merchants part of every deploy.
          </p>
          <Link href="/incidents" className="cta-link mt-6">
            Read the postmortem <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
