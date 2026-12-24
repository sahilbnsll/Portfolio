"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { change, USAGE, type Trend } from "@/lib/usage";
import type { Panel } from "@/lib/wall";
import { cn } from "@/lib/utils";
import Drawing from "./Drawing";

const KEY = "desk-key";
const SPANS = [7, 30, 90] as const;
type Row = { key: string; visitors: number; pageviews: number };
type Question = { id: string; body: string; created_at: string };
type Data = {
  span: number;
  waiting: Panel[];
  up: Panel[];
  used: Record<string, Trend>;
  likes: { path: string; n: number }[];
  questions: Question[];
  visits: { days: number; readers: Trend; pages: Row[] | null; from: Row[] | null; countries: Row[] | null; devices: Row[] | null } | null;
};
type Act = "approve" | "hide" | "delete" | "forget";

const NONE: Trend = { now: 0, before: 0, days: [] };
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const regions = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const country = (k: string) => (/^[A-Z]{2}$/.test(k) ? (regions?.of(k) ?? k) : k || "Unknown");
const source = (k: string) => (k === "" ? "Direct, or not said" : /^com\.linkedin/.test(k) ? "LinkedIn app" : k);
const page = (k: string) => (k === "/" ? "Home" : k);
const label = (k: string) => k.charAt(0).toUpperCase() + k.slice(1);

/** One series, day by day. The numbers beside it say the same thing, so it is hidden from screen readers. */
function Bars({ days, className }: { days: number[]; className?: string }) {
  const max = Math.max(1, ...days);
  const start = Date.now() - (days.length - 1) * 86_400_000;
  return (
    <span aria-hidden className={cn("flex items-end gap-px", className)}>
      {days.map((n, i) => (
        <span key={i} title={`${day.format(start + i * 86_400_000)}: ${n}`} className="flex h-full flex-1 items-end">
          <span className={cn("block w-full", n ? "bg-accent" : "bg-line")} style={{ height: n ? `${Math.max(10, (n / max) * 100)}%` : "2px" }} />
        </span>
      ))}
    </span>
  );
}

function Ranked({ title, rows, name }: { title: string; rows: Row[] | null; name: (k: string) => string }) {
  if (!rows?.length) return null;
  const max = Math.max(1, ...rows.map((r) => r.visitors));
  return (
    <div>
      <h3 className="font-bold">{title}</h3>
      <ul className="mt-2">
        {rows.map((r) => (
          <li key={r.key} className="border-b border-line py-2">
            <span className="flex justify-between gap-4 text-sm">
              <span className="min-w-0 break-words">{name(r.key)}</span>
              <span className="font-mono font-bold tabular-nums">{r.visitors}</span>
            </span>
            <span aria-hidden className="mt-1.5 block h-1 bg-accent" style={{ width: `${(r.visitors / max) * 100}%` }} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Heading({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <h2 className="display border-b-2 border-frame pb-3 text-3xl">
      {children} {count !== undefined && <span className="font-sans text-lg font-semibold text-ink-2">{count}</span>}
    </h2>
  );
}

/** Sahil's desk: drawings to approve, questions the assistant missed, who reads and what gets used. */
export default function Desk() {
  const id = useId();
  const [key, setKey] = useState("");
  const [span, setSpan] = useState<number>(30);
  const [data, setData] = useState<Data | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState("");

  const ask = useCallback(async (k: string, days: number, body?: unknown) => {
    const res = await fetch(body ? "/api/desk" : `/api/desk?days=${days}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${k}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.message ?? `The server answered ${res.status}.`);
    return j;
  }, []);
  const load = useCallback(
    async (k: string, days: number) => {
      setBusy(true);
      setMessage("");
      try {
        setData(await ask(k, days));
        sessionStorage.setItem(KEY, k);
      } catch (e) {
        setMessage(e instanceof Error ? e.message : "No answer.");
      }
      setBusy(false);
    },
    [ask],
  );
  useEffect(() => {
    const k = sessionStorage.getItem(KEY);
    if (k) {
      setKey(k);
      void load(k, 30);
    }
  }, [load]);
  const act = async (row: string, what: Act) => {
    setBusy(true);
    setSure("");
    try {
      await ask(key, span, { id: row, do: what });
      await load(key, span);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "No answer.");
      setBusy(false);
    }
  };

  const drawings = (title: string, items: Panel[], main: "approve" | "hide", empty: string) => (
    <section aria-label={title} className="mt-14">
      <Heading count={items.length}>{title}</Heading>
      {items.length ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <li key={p.id} className="border-[3px] border-frame bg-paper">
              <Drawing art={p} label={`Drawing by ${p.name || "no name"}`} />
              <div className="flex flex-wrap items-center gap-2 border-t-[3px] border-frame p-3">
                <span className="mr-auto font-semibold">
                  {p.name || "No name"}
                  {main === "hide" && (
                    <span className="block text-sm font-normal text-ink-2">
                      {p.hearts} {p.hearts === 1 ? "heart" : "hearts"}
                    </span>
                  )}
                </span>
                {sure === p.id ? (
                  <>
                    <button type="button" className="btn-ghost" onClick={() => setSure("")}>
                      Keep it
                    </button>
                    <button type="button" disabled={busy} className="btn-primary" onClick={() => void act(p.id, "delete")}>
                      Delete for good
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" disabled={busy} className="btn-ghost" onClick={() => setSure(p.id)}>
                      Delete
                    </button>
                    <button type="button" disabled={busy} className="btn-primary" onClick={() => void act(p.id, main)}>
                      {main === "approve" ? "Put it up" : "Take it down"}
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-ink-2">{empty}</p>
      )}
    </section>
  );

  if (!data)
    return (
      <div aria-busy={busy}>
        <form
          className="max-w-md"
          onSubmit={(e) => {
            e.preventDefault();
            void load(key, span);
          }}
        >
          <label htmlFor={`${id}-key`} className="block font-semibold">
            Desk key
          </label>
          <input id={`${id}-key`} type="password" autoComplete="current-password" required value={key} onChange={(e) => setKey(e.target.value)} className="field mt-2" />
          <button type="submit" disabled={busy} className="btn-primary mt-4">
            {busy ? "Opening…" : "Open"}
          </button>
        </form>
        <p role="alert" className="mt-4 font-medium text-accent empty:hidden">
          {message}
        </p>
      </div>
    );

  const v = data.visits;
  return (
    <div aria-busy={busy}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">Period</legend>
          {SPANS.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={span === d}
              disabled={busy}
              className="chip"
              onClick={() => {
                setSpan(d);
                void load(key, d);
              }}
            >
              {d} days
            </button>
          ))}
        </fieldset>
        <button type="button" disabled={busy} className="min-h-11 font-semibold underline underline-offset-4 hover:text-accent" onClick={() => void load(key, span)}>
          Refresh
        </button>
        <button
          type="button"
          className="min-h-11 font-semibold underline underline-offset-4 hover:text-accent"
          onClick={() => {
            sessionStorage.removeItem(KEY);
            setData(null);
            setKey("");
          }}
        >
          Lock the desk
        </button>
      </div>
      <p role="alert" className="mt-4 font-medium text-accent empty:hidden">
        {message}
      </p>

      {drawings("Waiting", data.waiting, "approve", "Nothing to look at.")}

      <section aria-label="Questions passed on" className="mt-14">
        <Heading count={data.questions.length}>Questions the assistant missed</Heading>
        {data.questions.length ? (
          <ul className="mt-3">
            {data.questions.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-line py-3">
                <span className="min-w-0 flex-1 basis-72 break-words">{q.body}</span>
                <span className="text-sm text-ink-2">{day.format(new Date(q.created_at))}</span>
                <button type="button" disabled={busy} className="min-h-11 text-sm font-semibold underline underline-offset-4 hover:text-accent" onClick={() => void act(q.id, "forget")}>
                  Done with it
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-5 text-ink-2">None passed on. They go away by themselves after 90 days.</p>
        )}
      </section>

      {v && (
        <section aria-label={`Readers in the last ${data.span} days`} className="mt-14">
          <Heading>Readers</Heading>
          <div className="mt-6 flex flex-wrap items-end gap-x-10 gap-y-4">
            <p>
              <span className="display block text-6xl leading-none tabular-nums">{v.readers.now.toLocaleString("en-US")}</span>
              <span className="mt-2 block text-sm text-ink-2">
                in {data.span} days
                {v.readers.before > 0 && ` · ${change(v.readers.now, v.readers.before)} on the ${data.span} before`}
              </span>
            </p>
            <Bars days={v.readers.days} className="h-24 min-w-[16rem] flex-1 border-b-2 border-frame" />
          </div>
          {v.days < data.span && <p className="mt-8 text-sm text-ink-2">The lists below cover the last {v.days} days, as far back as Vercel&apos;s free plan goes.</p>}
          <div className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            <Ranked title="Pages" rows={v.pages} name={page} />
            <Ranked title="Came from" rows={v.from} name={source} />
            <Ranked title="Countries" rows={v.countries} name={country} />
            <Ranked title="Devices" rows={v.devices} name={label} />
          </div>
        </section>
      )}

      <section aria-label={`Used in the last ${data.span} days`} className="mt-14">
        <Heading>What they did</Heading>
        <div className="mt-6 grid gap-x-12 gap-y-10 lg:grid-cols-3">
          {USAGE.map((g) => (
            <div key={g.title}>
              <h3 className="font-bold">{g.title}</h3>
              <dl className="mt-2">
                {g.events.map(([e, says]) => {
                  const t = data.used[e] ?? NONE;
                  return (
                    <div key={e} className={cn("flex items-center gap-3 border-b border-line py-2.5", !t.now && "text-ink-2")}>
                      <dt className="min-w-0 flex-1 text-sm">{says}</dt>
                      <dd className="flex items-center gap-3">
                        {t.now > 0 && <Bars days={t.days} className="h-5 w-16" />}
                        <span className="w-8 text-right font-mono font-bold tabular-nums">{t.now}</span>
                        <span className="w-12 text-right text-xs text-ink-2">{change(t.now, t.before)}</span>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          ))}
        </div>
      </section>

      {data.likes.length > 0 && (
        <section aria-label="Pages that helped" className="mt-14">
          <Heading>Pages that helped</Heading>
          <ul className="mt-3 max-w-2xl">
            {data.likes.map((l) => (
              <li key={l.path} className="flex justify-between gap-4 border-b border-line py-2.5">
                <a href={l.path} className="min-w-0 break-words underline underline-offset-4 hover:text-accent">
                  {l.path}
                </a>
                <span className="font-mono font-bold tabular-nums">{l.n}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {drawings("On the wall", data.up, "hide", "Nothing is up.")}
    </div>
  );
}
