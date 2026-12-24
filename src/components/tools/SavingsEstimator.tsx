"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, Link2, Printer, Upload } from "lucide-react";
import {
  estimate,
  EXAMPLES,
  LINES,
  money,
  range,
  REGIONS,
  totalOf,
  type Counts,
  type LeverId,
  type LineId,
  type Lines,
  type RegionId,
  type Setup,
  type Status,
} from "@/lib/savings";
import { keepBefore } from "@/lib/savings-compare";
import { count } from "@/lib/count";
import type { Imported } from "@/lib/savings-import";
import {
  decodePlan,
  encodePlan,
  examplePlan,
  firstYear,
  inPhase,
  ranked,
  readPlan,
  toCsv,
  toMarkdown,
  toNote,
  WHEN,
  type Plan,
} from "@/lib/savings-report";
import { NOTE_KEY } from "@/lib/savings-note";
import { CONTACT_LINK } from "@/components/nav";
import { cn } from "@/lib/utils";
import BillCompare from "./BillCompare";
import BillImport from "./BillImport";
import CopyButton from "./CopyButton";
import PlanStep from "./PlanStep";
import YearChart from "./YearChart";

/**
 * The AWS savings estimator. Left: the bill, line by line, either typed or read from a real AWS
 * export, and what kind of workloads are behind it. Right: what could go, the next twelve bills and
 * the plan, step by step, with the commands to carry it out. The maths is in lib/savings.ts.
 *
 * The plan is kept in this browser (local storage) and, when someone shares it, in the link's
 * fragment. Neither is ever sent to a server.
 */
const STORE = "aws-savings";

const SETUP: { id: keyof Setup; label: string; hint: string }[] = [
  { id: "nonProd", label: "Dev, test and staging", hint: "Anything that could be off at night." },
  { id: "flex", label: "Can be interrupted", hint: "Queue workers, batch jobs, CI, stateless replicas." },
  { id: "steady", label: "Runs all day, every day", hint: "What you'd still be running in a year." },
];

const COUNTS: { id: keyof Counts; label: string; unit: string; hint: string }[] = [
  { id: "gp2Gb", label: "gp2 volumes", unit: "GB", hint: "The command under “Move gp2 volumes to gp3” adds them up." },
  { id: "unattachedGb", label: "Volumes attached to nothing", unit: "GB", hint: "“Available” in the EC2 console." },
  { id: "idleIps", label: "Public IPs attached to nothing", unit: "IPs", hint: "Elastic IPs with no instance or load balancer." },
  {
    id: "natS3Gb",
    label: "S3 and DynamoDB traffic through NAT",
    unit: "GB a month",
    hint: "All NAT traffic is NatGateway-Bytes in Cost Explorer. VPC flow logs show S3's share.",
  },
  { id: "eksExtended", label: "EKS clusters on extended support", unit: "clusters", hint: "The fee sits in “Everything else”." },
];

const field =
  "w-full rounded-md border-2 border-frame bg-paper font-mono text-ink tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const digits = (s: string, max = 8) => s.replace(/\D/g, "").slice(0, max);

export default function SavingsEstimator() {
  const id = useId();
  const [plan, setPlan] = useState<Plan>(() => examplePlan(EXAMPLES[0].id));
  const [importing, setImporting] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [sort, setSort] = useState<"when" | "saving">("when");
  /** what the last "load" replaced, so it can be undone */
  const [undo, setUndo] = useState<Plan | null>(null);
  const [said, setSaid] = useState("");
  const edited = useRef(false);
  const result = useRef<HTMLHeadingElement>(null);

  // a shared link wins over what this browser remembers; it is only saved here once it's edited
  useEffect(() => {
    let saved: Plan | null = null;
    try {
      saved = readPlan(JSON.parse(localStorage.getItem(STORE) ?? "null"));
    } catch {}
    const load = () => {
      const packed = location.hash.match(/^#plan=([\w-]+)$/)?.[1];
      if (!packed) return false;
      const shared = decodePlan(packed);
      history.replaceState(history.state, "", location.pathname + location.search);
      if (!shared) {
        setSaid("That link is broken or cut off, so the plan in it couldn't be opened.");
        return false;
      }
      setPlan(shared);
      setUndo(saved);
      setNotes([]);
      setSaid(saved ? "You opened a shared plan. Your own is still here." : "You opened a shared plan. Changes stay in your browser.");
      return true;
    };
    if (!load() && saved) setPlan(saved);
    window.addEventListener("hashchange", load);
    return () => window.removeEventListener("hashchange", load);
  }, []);

  useEffect(() => {
    if (!edited.current) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORE, JSON.stringify(plan));
      } catch {}
    }, 300);
    return () => clearTimeout(t);
  }, [plan]);

  const change = useCallback((fn: (p: Plan) => Plan) => {
    edited.current = true;
    setPlan(fn);
  }, []);
  /** Swap the whole plan for another, and offer the old one back if it was more than an untouched example. */
  const load = (next: Plan, message: string) => {
    const mine = !plan.source.startsWith("Example") || Object.keys(plan.status).length > 0;
    setUndo(mine ? plan : null);
    setSaid(message);
    setNotes([]);
    change(() => next);
  };

  const setLine = (line: LineId, v: number) =>
    change((p) => ({ ...p, lines: { ...p.lines, [line]: v }, source: p.source.startsWith("Example") ? "Typed in" : p.source }));
  const setStatus = (lever: LeverId, s?: Status) =>
    change((p) => {
      const status = { ...p.status };
      if (s) status[lever] = s;
      else delete status[lever];
      return { ...p, status };
    });
  const setSetup = (key: keyof Setup, v: number) =>
    change((p) => {
      const setup = { ...p.setup, [key]: v };
      // the two describe the same compute, so together they can't pass 100%
      if (key === "flex") setup.steady = Math.min(setup.steady, 100 - v);
      if (key === "steady") setup.flex = Math.min(setup.flex, 100 - v);
      return { ...p, setup };
    });

  const onBill = (b: Imported, compare: boolean) => {
    // a newer bill already shows what the finished steps saved, so they mustn't be counted on it again
    const status = compare ? Object.fromEntries(Object.keys(plan.status).map((k) => [k, "skip" as const])) : {};
    load(
      {
        lines: b.lines,
        setup: plan.setup,
        counts: b.counts,
        facts: b.facts,
        status,
        source: b.period,
        region: b.region ?? plan.region,
        ...(compare && { before: keepBefore(plan.lines, plan.source, e) }),
      },
      `Read ${money(totalOf(b.lines))} a month from your bill (${b.period}).`,
    );
    count(compare ? "savings-compare" : "savings-import");
    setNotes(b.notes);
    setImporting(false);
    result.current?.focus();
  };

  const e = useMemo(() => estimate(plan), [plan]);
  const y = firstYear(e);
  const top = Math.max(1, ...e.levers.map((l) => l.high));
  const isExample = plan.source.startsWith("Example");
  const region = plan.region ?? "us-east-1";

  const active = e.levers.filter((l) => l.status !== "skip" && l.high >= 0.5);
  const rest = e.levers.filter((l) => l.status === "skip" || l.high < 0.5);
  const groups =
    sort === "saving"
      ? [{ title: "Biggest first", levers: ranked(e) }]
      : (["week", "month", "quarter"] as const).map((ph) => ({ title: WHEN[ph], levers: inPhase(e, ph) }));

  const download = () => {
    const url = URL.createObjectURL(new Blob(["\uFEFF" + toCsv(e)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "aws-savings-plan.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const pageUrl = () => location.origin + location.pathname;
  const leaveNote = () => {
    count("savings-send");
    try {
      sessionStorage.setItem(NOTE_KEY, toNote(e));
    } catch {}
  };

  return (
    <>
      <div className="print:hidden">
        <div className="mb-8 border-2 border-frame bg-panel p-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <button
              type="button"
              className="btn-primary"
              aria-expanded={importing}
              aria-controls={`${id}-import`}
              onClick={() => setImporting((v) => !v)}
            >
              <Upload aria-hidden className="size-4" /> Use my real bill
            </button>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Try an example">
              <span className="mr-1 text-sm text-ink-2">or try</span>
              {EXAMPLES.map((x) => {
                const on = plan.source === `Example: ${x.label}`;
                return (
                  <button
                    key={x.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => load(examplePlan(x.id), `Loaded an example: ${x.label}.`)}
                    className={cn(
                      "min-h-10 rounded-md border-2 border-frame px-3 text-sm font-semibold transition-colors",
                      on ? "bg-ink text-paper" : "bg-paper hover:bg-accent hover:text-accent-ink",
                    )}
                  >
                    {x.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div role="status">
            {(said || notes.length > 0) && (
              <div className="mt-4 space-y-1.5 text-sm">
                {said && (
                  <p className="font-medium">
                    {said}{" "}
                    {undo && (
                      <button
                        type="button"
                        className="font-semibold underline decoration-accent decoration-2 underline-offset-4"
                        onClick={() => {
                          change(() => undo);
                          setUndo(null);
                          setNotes([]);
                          setSaid("Your own numbers are back.");
                        }}
                      >
                        Go back to mine
                      </button>
                    )}
                  </p>
                )}
                {notes.map((n) => (
                  <p key={n} className="max-w-[75ch] text-ink-2">
                    {n}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
        <div id={`${id}-import`} hidden={!importing} className="mb-12">
          <BillImport onBill={onBill} current={isExample || e.bill === 0 ? undefined : plan.source || "your numbers"} />
        </div>
        {plan.before && <BillCompare before={plan.before} now={plan.lines} source={plan.source} onForget={() => change(({ before: _, ...p }) => p)} />}

        <div className="grid gap-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-12">
          <div className="min-w-0 self-start">
            {/* on a phone the answer sits below the form, so it follows along while the numbers change */}
            <a
              href="#savings-result"
              className="glass-strong sticky top-[4.5rem] z-20 mb-5 flex min-h-11 items-center justify-between gap-3 border-2 border-frame px-4 py-2 text-sm lg:hidden"
            >
              <span>Could lose</span>
              <strong className="font-mono font-semibold tabular-nums">{range(e.low, e.high)} a month</strong>
            </a>
            <div className="manga-sheet">
              <form className="manga-cell p-5 sm:p-7" onSubmit={(ev) => ev.preventDefault()} aria-labelledby={`${id}-bill`}>
                <h2 id={`${id}-bill`} className="display text-2xl">
                  Your bill
                </h2>
                <p className="mt-1 text-sm text-ink-2">
                  {isExample ? "Example numbers. Type over them." : `${plan.source || "Your numbers"}, USD a month.`}
                </p>
                <TotalField
                  id={`${id}-total`}
                  lines={plan.lines}
                  onLines={(lines) => change((p) => ({ ...p, lines, source: p.source.startsWith("Example") ? "Typed in" : p.source }))}
                />
                <label htmlFor={`${id}-region`} className="mt-5 flex items-center justify-between gap-4 text-sm font-semibold">
                  Mostly in
                  <select id={`${id}-region`} value={region} onChange={(ev) => change((p) => ({ ...p, region: ev.target.value as RegionId }))} className="field h-11 w-auto py-0 text-sm font-normal">
                    {Object.entries(REGIONS).map(([k, r]) => (
                      <option key={k} value={k}>
                        {r.name} ({k})
                      </option>
                    ))}
                  </select>
                </label>
                <ul className="mt-5 divide-y divide-line border-y border-line">
                  {LINES.map((l) => {
                    const share = e.bill ? (plan.lines[l.id] / e.bill) * 100 : 0;
                    return (
                      <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-x-4 py-2">
                        <label htmlFor={`${id}-${l.id}`} className="min-w-0 text-sm font-medium leading-snug">
                          {l.label}
                          {l.hint && <span className="block text-xs font-normal text-ink-2">{l.hint}</span>}
                          <span
                            aria-hidden
                            className="mt-1.5 block h-1 origin-left bg-accent transition-transform duration-300 motion-reduce:transition-none"
                            style={{ transform: `scaleX(${share / 100})` }}
                          />
                        </label>
                        <span className="relative">
                          <span aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-sm text-ink-2">
                            $
                          </span>
                          <input
                            id={`${id}-${l.id}`}
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="0"
                            value={plan.lines[l.id] ? String(plan.lines[l.id]) : ""}
                            onChange={(ev) => setLine(l.id, Number(digits(ev.target.value)))}
                            className={cn(field, "h-10 pl-6 pr-2.5 text-right text-sm placeholder:text-ink-2")}
                          />
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <h3 className="display mt-9 text-xl">What runs on it</h3>
                <p className="mt-1 text-sm text-ink-2">Rough shares of your compute.</p>
                <div className="mt-4 space-y-5">
                  {SETUP.map((s) => (
                    <div key={s.id}>
                      <label htmlFor={`${id}-${s.id}`} className="flex items-baseline justify-between gap-4 text-sm font-medium">
                        {s.label}
                        <span className="font-mono tabular-nums text-accent">{plan.setup[s.id]}%</span>
                      </label>
                      <input
                        id={`${id}-${s.id}`}
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={plan.setup[s.id]}
                        aria-valuetext={`${plan.setup[s.id]}%`}
                        aria-describedby={`${id}-${s.id}-hint`}
                        onChange={(ev) => setSetup(s.id, Number(ev.target.value))}
                        style={{ "--v": `${plan.setup[s.id]}%` } as React.CSSProperties}
                        className="mt-1 w-full"
                      />
                      <span id={`${id}-${s.id}-hint`} className="block text-xs text-ink-2">
                        {s.hint}
                      </span>
                    </div>
                  ))}
                </div>

                <details className="group mt-8 border-t-2 border-frame pt-5">
                  <summary className="cursor-pointer">
                    <span className="display text-xl">Things you can count</span>
                    <span className="mt-1 block text-sm text-ink-2">
                      Each one turns an assumption into an exact number. Leave blank what you don&apos;t know.
                    </span>
                  </summary>
                  <div className="mt-5 space-y-4">
                    {COUNTS.map((c) => (
                      <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_7rem] items-start gap-x-4">
                        <label htmlFor={`${id}-${c.id}`} className="text-sm font-medium leading-snug">
                          {c.label} <span className="font-normal text-ink-2">({c.unit})</span>
                          <span className="mt-0.5 block text-xs font-normal text-ink-2">{c.hint}</span>
                        </label>
                        <input
                          id={`${id}-${c.id}`}
                          inputMode="numeric"
                          autoComplete="off"
                          value={plan.counts[c.id] ?? ""}
                          onChange={(ev) => {
                            const d = digits(ev.target.value);
                            change((p) => ({ ...p, counts: { ...p.counts, [c.id]: d === "" ? undefined : Number(d) } }));
                          }}
                          className={cn(field, "h-10 px-2.5 text-right text-sm")}
                        />
                      </div>
                    ))}
                  </div>
                </details>
              </form>
            </div>
          </div>

          {/* beside a long form, the answer stays in view while its numbers change */}
          <div className="min-w-0 self-start lg:sticky lg:top-24">
            <section aria-labelledby="savings-result" className="comic-panel bg-flood p-6 text-flood-ink sm:p-8">
              <h2 id="savings-result" ref={result} tabIndex={-1} className="scroll-mt-24 text-base font-semibold">
                {e.bill > 0 ? `Out of ${money(e.bill)} a month, you could save` : "Type in a line of your bill to start"}
              </h2>
              <p className="display mt-3 text-[clamp(2.4rem,6vw,4.5rem)] tabular-nums leading-none">{range(e.low, e.high)}</p>
              <p className="mt-3 max-w-[46ch] text-lg leading-snug">
                {e.high > 0 ? (
                  <>
                    every month, {Math.round(e.lowPct)}–{Math.round(e.highPct)}% of the bill. In the first year that comes to {range(y.low, y.high)},
                    because the steps take time.
                  </>
                ) : (
                  <>a month. Nothing in the plan applies yet.</>
                )}
              </p>
              {e.doneHigh > 0 && (
                <div className="mt-5">
                  <p className="text-sm font-semibold">Done so far: {range(e.doneLow, e.doneHigh)} a month</p>
                  <span aria-hidden className="mt-2 block h-3 border-2 border-current">
                    <span
                      className="block h-full origin-left bg-current transition-transform duration-500 motion-reduce:transition-none"
                      style={{ transform: `scaleX(${(e.doneLow + e.doneHigh) / Math.max(1, e.low + e.high)})` }}
                    />
                  </span>
                </div>
              )}
            </section>
            {/* only the total is announced, and only once typing pauses */}
            <Announce text={e.high > 0 ? `Could save ${range(e.low, e.high)} a month` : ""} />

            <div className="mt-7 flex flex-wrap gap-3" role="group" aria-label="Take the plan with you">
              <CopyButton
                text={() => {
                  count("savings-share");
                  return `${pageUrl()}#plan=${encodePlan(plan)}`;
                }}
              >Share link</CopyButton>
              <CopyButton text={() => toMarkdown(e, plan.source, pageUrl())}>Copy checklist</CopyButton>
              <button type="button" className="btn-ghost" onClick={download}>
                <Download aria-hidden className="size-4" /> Spreadsheet
              </button>
              <button type="button" className="btn-ghost" onClick={() => window.print()}>
                <Printer aria-hidden className="size-4" /> Print or PDF
              </button>
            </div>
            <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-ink-2">
              <Link2 aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              The link holds your numbers, so anyone you give it to can read them. This site can&apos;t.
            </p>

            <div className="mt-9">
              <YearChart estimate={e} />
            </div>
          </div>
        </div>

        <section aria-labelledby={`${id}-plan`} className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id={`${id}-plan`} className="display text-3xl">
              The plan
            </h2>
            <div role="group" aria-label="Order of the plan" className="flex border-2 border-frame">
              {(["when", "saving"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={sort === s}
                  onClick={() => setSort(s)}
                  className={cn(
                    "min-h-10 px-3.5 text-sm font-semibold transition-colors",
                    sort === s ? "bg-ink text-paper" : "bg-paper hover:text-accent",
                  )}
                >
                  {s === "when" ? "What to do first" : "Biggest first"}
                </button>
              ))}
            </div>
          </div>
          {active.length === 0 && <p className="mt-6 text-ink-2">Nothing left to save here. Put a step back below, or add a line to the bill.</p>}
          {groups.map(
            (g) =>
              g.levers.length > 0 && (
                <div key={g.title} className="mt-8">
                  <h3 className="flex flex-wrap items-baseline justify-between gap-x-6 border-b-2 border-frame pb-2">
                    <span className="display text-xl">{g.title}</span>
                    <span className="font-mono text-sm tabular-nums text-ink-2">
                      {range(
                        g.levers.reduce((s, l) => s + l.low, 0),
                        g.levers.reduce((s, l) => s + l.high, 0),
                      )}{" "}
                      a month
                    </span>
                  </h3>
                  <ul className="divide-y divide-line">
                    {g.levers.map((l) => (
                      <PlanStep key={l.id} lever={l} top={top} region={region} onStatus={(s) => setStatus(l.id, s)} />
                    ))}
                  </ul>
                </div>
              ),
          )}
          {rest.length > 0 && (
            <div className="mt-10">
              <h3 className="display border-b-2 border-frame pb-2 text-xl">Not counted</h3>
              <ul className="divide-y divide-line">
                {rest.map((l) => (
                  <PlanStep key={l.id} lever={l} top={top} region={region} onStatus={(s) => setStatus(l.id, s)} />
                ))}
              </ul>
            </div>
          )}
        </section>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-2 border-frame bg-panel p-5 sm:p-7">
          <div>
            <h2 className="display text-2xl">Stuck on a step, or short on time?</h2>
            <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-ink-2">
              Send me the plan and I&apos;ll tell you where I&apos;d start. It opens as a letter you can edit; nothing goes out until you send it.
            </p>
          </div>
          <Link href={`${CONTACT_LINK.href}?topic=${encodeURIComponent("Contract or freelance")}`} onClick={leaveNote} className="btn-accent">
            Send Sahil this plan <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </div>

      {/* paper gets a report, not a form */}
      <div className="hidden print:block">
        <h2 className="display text-3xl">
          {range(e.low, e.high)} a month, out of {money(e.bill)}
        </h2>
        <p className="mt-2">
          {plan.source}. {range(y.low, y.high)} in the first year. {e.doneHigh > 0 && `Done so far: ${range(e.doneLow, e.doneHigh)} a month.`}
        </p>
        {(["week", "month", "quarter"] as const).map((ph) => {
          const own = inPhase(e, ph);
          return (
            own.length > 0 && (
              <div key={ph} className="mt-6">
                <h3 className="display border-b-2 border-black pb-1 text-xl">{WHEN[ph]}</h3>
                {own.map((l) => (
                  <div key={l.id} className="break-inside-avoid border-b border-black/20 py-2 text-sm">
                    <p className="flex justify-between gap-6 font-semibold">
                      <span>
                        {l.status === "done" ? "☑" : "☐"} {l.label}
                      </span>
                      <span className="shrink-0">{range(l.low, l.high)} a month</span>
                    </p>
                    <p>
                      {l.effort}. {l.risk}. {l.assumption}
                    </p>
                  </div>
                ))}
              </div>
            )
          );
        })}
        <p className="mt-4 text-sm">An estimate from AWS list prices and typical ranges, not a quote. sahilbansal.net/aws-savings</p>
      </div>
    </>
  );
}

/** The whole bill in one box. Changing it scales every line, so a total is enough to start with. */
function TotalField({ id, lines, onLines }: { id: string; lines: Lines; onLines: (l: Lines) => void }) {
  const total = totalOf(lines);
  const [draft, setDraft] = useState<string | null>(null);
  const from = useRef(lines);
  return (
    <div className="mt-5">
      <label htmlFor={id} className="block text-sm font-semibold">
        Total a month
      </label>
      <span className="relative mt-2 block">
        <span aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-lg text-ink-2">
          $
        </span>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          aria-describedby={`${id}-hint`}
          value={draft ?? String(Math.round(total))}
          onFocus={() => {
            from.current = lines;
            setDraft(String(Math.round(total)));
          }}
          onBlur={() => setDraft(null)}
          onChange={(ev) => {
            const d = digits(ev.target.value);
            setDraft(d);
            const n = Number(d);
            const was = totalOf(from.current);
            if (!n) return;
            const next = { ...from.current };
            if (was <= 0) next.other = n;
            else {
              for (const l of LINES) next[l.id] = Math.round((from.current[l.id] / was) * n);
              // rounding leaves a dollar or two over: the biggest line takes it
              const big = LINES.reduce((a, b) => (next[b.id] > next[a.id] ? b : a));
              next[big.id] += n - totalOf(next);
            }
            onLines(next);
          }}
          className={cn(field, "h-12 pl-8 pr-3 text-xl font-semibold shadow-[3px_3px_0_rgb(var(--shade))]")}
        />
      </span>
      <span id={`${id}-hint`} className="mt-2 block text-xs text-ink-2">
        Only know the total? Change it and the lines below follow.
      </span>
    </div>
  );
}

function Announce({ text }: { text: string }) {
  const [now, setNow] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setNow(text), 900);
    return () => clearTimeout(t);
  }, [text]);
  return (
    <p aria-live="polite" className="sr-only">
      {now}
    </p>
  );
}
