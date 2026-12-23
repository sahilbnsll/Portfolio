"use client";

import { useId, useMemo, useState } from "react";
import { estimate, LEVERS, money, type LeverId } from "@/lib/savings";
import { cn } from "@/lib/utils";

/**
 * The AWS savings estimator: a monthly bill, how it splits, what is already done, and a live
 * low–high range per lever. All the maths and the assumptions are in lib/savings.ts.
 */
export default function SavingsEstimator() {
  const id = useId();
  const [bill, setBill] = useState("10000");
  const [compute, setCompute] = useState(60);
  const [storage, setStorage] = useState(15);
  const [natGb, setNatGb] = useState("0");
  const [done, setDone] = useState<Partial<Record<LeverId, boolean>>>({});

  const storageMax = 100 - compute;
  const storageShare = Math.min(storage, storageMax);
  const r = useMemo(
    () =>
      estimate({
        bill: Number(bill),
        computePct: compute,
        storagePct: storageShare,
        natGb: Number(natGb),
        done,
      }),
    [bill, compute, storageShare, natGb, done],
  );
  const top = Math.max(1, ...r.levers.map((l) => l.high));
  const range = (lo: number, hi: number) =>
    Math.round(lo) === Math.round(hi) ? money(lo) : `${money(lo)}–${money(hi)}`;

  const field =
    "mt-2 w-full rounded-md border-2 border-frame bg-paper px-3 py-2.5 font-mono text-base text-ink shadow-[3px_3px_0_rgb(var(--shade))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  const label = "block text-sm font-semibold text-ink";
  const hint = "mt-1.5 block text-xs text-ink-2";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_1fr] lg:gap-12">
      <div className="manga-sheet self-start">
        <form
          className="manga-cell space-y-7 p-6 sm:p-7"
          onSubmit={(e) => e.preventDefault()}
          aria-label="Your AWS bill"
        >
          <p className="comic-caption">Your bill</p>
          <div>
            <label htmlFor={`${id}-bill`} className={label}>
              Monthly AWS bill (USD)
            </label>
            <input
              id={`${id}-bill`}
              type="number"
              inputMode="numeric"
              min={0}
              step={500}
              value={bill}
              onChange={(e) => setBill(e.target.value)}
              className={field}
            />
          </div>
          <div>
            <label htmlFor={`${id}-compute`} className={label}>
              Compute share:{" "}
              <span className="font-mono text-accent">{compute}%</span>
            </label>
            <input
              id={`${id}-compute`}
              type="range"
              min={0}
              max={100}
              step={5}
              value={compute}
              onChange={(e) => setCompute(Number(e.target.value))}
              style={{ "--v": `${compute}%` } as React.CSSProperties}
              className="mt-2 w-full"
            />
            <span className={hint}>
              EC2, EKS, ECS, Fargate, Lambda, RDS instances.
            </span>
          </div>
          <div>
            <label htmlFor={`${id}-storage`} className={label}>
              Storage share:{" "}
              <span className="font-mono text-accent">{storageShare}%</span>
            </label>
            <input
              id={`${id}-storage`}
              type="range"
              min={0}
              max={storageMax}
              step={5}
              value={storageShare}
              onChange={(e) => setStorage(Number(e.target.value))}
              style={{ "--v": `${storageMax ? (storageShare / storageMax) * 100 : 0}%` } as React.CSSProperties}
              className="mt-2 w-full"
            />
            <span className={hint}>
              EBS volumes, snapshots, S3. The rest of the bill is everything
              else.
            </span>
          </div>
          <div>
            <label htmlFor={`${id}-nat`} className={label}>
              S3 / DynamoDB traffic through a NAT gateway (GB a month)
            </label>
            <input
              id={`${id}-nat`}
              type="number"
              inputMode="numeric"
              min={0}
              step={100}
              value={natGb}
              onChange={(e) => setNatGb(e.target.value)}
              aria-describedby={`${id}-nat-hint`}
              className={field}
            />
            <span id={`${id}-nat-hint`} className={hint}>
              Not sure? Leave it at 0. Cost Explorer shows it as
              NatGateway-Bytes.
            </span>
          </div>
          <fieldset>
            <legend className={label}>Already doing</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {LEVERS.map((l) => (
                <label
                  key={l.id}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm text-ink"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(done[l.id])}
                    onChange={(e) =>
                      setDone((d) => ({ ...d, [l.id]: e.target.checked }))
                    }
                  />
                  {l.label}
                </label>
              ))}
            </div>
          </fieldset>
        </form>
      </div>

      <section aria-labelledby={`${id}-result`} className="min-w-0">
        <div className="border-2 border-frame bg-flood p-6 text-flood-ink shadow-[6px_6px_0_rgb(var(--shade))] sm:p-8">
          <h2
            id={`${id}-result`}
            className="font-mono text-xs font-semibold uppercase tracking-[0.14em]"
          >
            A rough range
          </h2>
          <p aria-live="polite" className="mt-3">
            <span className="display block text-[clamp(2.4rem,6vw,4.5rem)] leading-none">
              {range(r.low, r.high)}
            </span>
            <span className="mt-2 block text-lg">
              a month, so {range(r.low * 12, r.high * 12)} a year
              {r.high > 0 && (
                <>
                  {" "}
                  ({Math.round(r.lowPct)}–{Math.round(r.highPct)}% of the bill)
                </>
              )}
              .
            </span>
          </p>
        </div>

        <h3 className="display mt-10 text-2xl">Where it would come from</h3>
        <ul className="mt-5 divide-y-2 divide-frame/15 border-y-2 border-frame">
          {r.levers.map((l) => {
            const off = done[l.id];
            return (
              <li
                key={l.id}
                className="grid gap-2 py-4 sm:grid-cols-[1fr_8.5rem] sm:items-start sm:gap-6"
              >
                <div className="min-w-0">
                  <p
                    className={cn(
                      "font-semibold",
                      off && "text-ink-2 line-through",
                    )}
                  >
                    {l.label}
                  </p>
                  <p className="mt-0.5 text-sm text-ink-2">{l.what}</p>
                  <span
                    aria-hidden
                    className="mt-2.5 block h-2.5 border-2 border-frame bg-paper"
                  >
                    <span
                      className="block h-full bg-accent transition-[width] duration-300 motion-reduce:transition-none"
                      style={{ width: `${(l.high / top) * 100}%` }}
                    />
                  </span>
                  <p className="mt-2 font-mono text-[0.7rem] text-ink-2">
                    Assumes: {l.assumption}
                  </p>
                </div>
                <p className="font-mono text-sm font-semibold sm:text-right">
                  {off
                    ? "already done"
                    : l.high > 0
                      ? `${range(l.low, l.high)}/mo`
                      : "—"}
                </p>
              </li>
            );
          })}
        </ul>
        <p className="mt-5 text-sm leading-relaxed text-ink-2">
          This is a starting point, not a quote: the ranges are conservative
          averages and your workloads will differ. Prices are AWS list prices in
          us-east-1. Nothing you type here leaves your browser.
        </p>
      </section>
    </div>
  );
}
