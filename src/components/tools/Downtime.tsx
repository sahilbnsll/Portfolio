"use client";

import { useEffect, useId, useState } from "react";
import { allowed, chain, MONTH_S, needs, PERIODS, readTarget, showTarget, spell, TARGETS } from "@/lib/uptime";
import { cn } from "@/lib/utils";
import CopyButton from "./CopyButton";

const money = (n: number, sign: string) => `${sign}${n.toLocaleString("en-US", { maximumFractionDigits: n < 100 ? 2 : 0 })}`;
const SIGNS = ["$", "€", "£", "₹"];
const positive = (s: string) => {
  const n = Number(s.replace(/[,\s]/g, ""));
  return s.trim() && Number.isFinite(n) && n > 0 ? n : 0;
};

/** An uptime target in, minutes and money out. The target travels in the address, so a link keeps it. */
export default function Downtime() {
  const id = useId();
  const [text, setText] = useState("99.9");
  const [links, setLinks] = useState(1);
  const [income, setIncome] = useState("");
  const [sign, setSign] = useState("$");
  const [outage, setOutage] = useState("");
  const target = readTarget(text);

  useEffect(() => {
    const t = new URLSearchParams(location.search).get("target");
    if (t && readTarget(t)) setText(t);
  }, []);
  useEffect(() => {
    if (!target) return;
    const url = new URL(location.href);
    if (target === 99.9) url.searchParams.delete("target");
    else url.searchParams.set("target", String(target));
    if (url.href !== location.href) history.replaceState(history.state, "", url);
  }, [target]);

  const real = target ? chain(target, links) : 0;
  const month = target ? allowed(real, MONTH_S) : 0;
  const perHour = positive(income) / 730;
  const down = positive(outage) * 60;
  const need = needs(real || 99.9);

  return (
    <div>
      <div className="manga-sheet lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="manga-cell min-w-0 p-5 sm:p-8">
          <fieldset>
            <legend className="display text-2xl">The promise</legend>
            <div className="mt-4 flex flex-wrap gap-2">
              {TARGETS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={target === t}
                  onClick={() => setText(String(t))}
                  className={cn(
                    "press min-h-11 rounded-md border-2 border-frame px-3.5 font-mono font-semibold tabular-nums",
                    target === t ? "bg-ink text-paper" : "bg-paper hover:bg-panel",
                  )}
                >
                  {t}%
                </button>
              ))}
            </div>
            <label htmlFor={`${id}-t`} className="mt-5 block text-sm font-semibold">
              Or your own, in percent
            </label>
            <input
              id={`${id}-t`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              inputMode="decimal"
              autoComplete="off"
              maxLength={9}
              aria-invalid={!target}
              aria-describedby={target ? undefined : `${id}-bad`}
              className="field mt-1.5 max-w-[10rem] font-mono"
            />
            {!target && (
              <p id={`${id}-bad`} role="alert" className="mt-2 text-sm font-medium text-accent">
                Type a number from 50 up to, but not including, 100.
              </p>
            )}
          </fieldset>
          <label htmlFor={`${id}-n`} className="mt-7 flex items-baseline justify-between gap-4 font-semibold">
            Services that must all work <output className="display text-3xl tabular-nums">{links}</output>
          </label>
          <input
            id={`${id}-n`}
            type="range"
            min={1}
            max={12}
            value={links}
            onChange={(e) => setLinks(Number(e.target.value))}
            aria-describedby={`${id}-nh`}
            className="mt-1 w-full"
          />
          <p id={`${id}-nh`} className="mt-2 text-sm leading-relaxed text-ink-2">
            {links === 1 || !target
              ? "A page that needs a login, a database and a payment provider is a chain: each one can break it."
              : `${links} services at ${showTarget(target)} each make ${showTarget(real)} together.`}
          </p>
        </div>

        <div className="manga-cell flex min-w-0 flex-col !bg-flood p-5 text-flood-ink sm:p-8">
          <p className="font-semibold">Down for at most, in a month</p>
          <p aria-live="polite" className="display mt-2 text-[clamp(2.75rem,8vw,5.5rem)]">
            {target ? spell(month) : "?"}
          </p>
          {target && (
            <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              {PERIODS.filter((p) => p.id !== "month").map((p) => (
                <div key={p.id}>
                  <dt className="text-sm">{p.name}</dt>
                  <dd className="font-mono font-bold tabular-nums">{spell(allowed(real, p.seconds))}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-auto pt-8">
            <CopyButton
              text={() =>
                `${showTarget(real)} uptime allows ${PERIODS.map((p) => `${spell(allowed(real, p.seconds))} ${p.name.toLowerCase()}`).join(", ")}.\n${location.href}`
              }
            >
              Copy the numbers
            </CopyButton>
          </div>
        </div>
      </div>

      {target && (
        <div className="mt-12 grid gap-x-12 gap-y-12 lg:grid-cols-2">
          <section aria-labelledby={`${id}-need`}>
            <h2 id={`${id}-need`} className="display text-3xl">
              What it takes
            </h2>
            <p className="mt-5 border-t-2 border-frame pt-5 text-xl font-bold">{need.title}</p>
            <p className="mt-2 max-w-prose leading-relaxed text-ink-2">{need.says}</p>
            <label htmlFor={`${id}-o`} className="mt-8 block font-semibold">
              Your last outage, in minutes
            </label>
            <input
              id={`${id}-o`}
              value={outage}
              onChange={(e) => setOutage(e.target.value)}
              inputMode="decimal"
              autoComplete="off"
              maxLength={8}
              placeholder="25"
              className="field mt-1.5 max-w-[10rem] font-mono"
            />
            <p role="status" className="mt-3 min-h-7 font-medium">
              {down > 0 &&
                (down <= month
                  ? `That used ${Math.max(1, Math.round((down / month) * 100))}% of the month's allowance.`
                  : `That's ${(down / month).toFixed(down / month < 10 ? 1 : 0)} months of allowance in one go.`)}
            </p>
          </section>
          <section aria-labelledby={`${id}-cost`}>
            <h2 id={`${id}-cost`} className="display text-3xl">
              What it costs
            </h2>
            <div className="mt-5 border-t-2 border-frame pt-5">
              <label htmlFor={`${id}-i`} className="block font-semibold">
                What the service earns in a month
              </label>
              <div className="mt-1.5 flex max-w-xs gap-2">
                <select aria-label="Currency" value={sign} onChange={(e) => setSign(e.target.value)} className="field w-20 shrink-0">
                  {SIGNS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <input
                  id={`${id}-i`}
                  value={income}
                  onChange={(e) => setIncome(e.target.value)}
                  inputMode="decimal"
                  autoComplete="off"
                  maxLength={15}
                  placeholder="50,000"
                  className="field min-w-0 font-mono"
                />
              </div>
              {perHour > 0 ? (
                <dl aria-live="polite" className="mt-6 divide-y-2 divide-frame/15">
                  {[
                    ["An hour down", perHour],
                    ["The month's allowance, all used", (perHour * month) / 3600],
                    ...(down > 0 ? [["Your last outage", (perHour * down) / 3600]] : []),
                  ].map(([name, n]) => (
                    <div key={name as string} className="flex items-baseline justify-between gap-4 py-3">
                      <dt>{name}</dt>
                      <dd className="font-mono text-lg font-bold tabular-nums">{money(n as number, sign)}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-4 text-ink-2">Lost sales only, spread evenly over the month. It stays in your browser.</p>
              )}
              {perHour > 0 && (
                <p className="mt-3 text-sm leading-relaxed text-ink-2">
                  Lost sales only. Credits, overtime and people who don&apos;t come back are extra, and an outage at your busiest hour costs more.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
