import { money, range, LINES } from "@/lib/savings";
import { compare, type Before } from "@/lib/savings-compare";
import type { Lines } from "@/lib/savings";
import { cn } from "@/lib/utils";

const signed = (n: number) => (Math.round(n) === 0 ? "the same" : `${n > 0 ? "+" : "−"}${money(Math.abs(n))}`);

/** This bill against the one before it: did the finished steps pay off, and what crept up. */
export default function BillCompare({ before, now, source, onForget }: { before: Before; now: Lines; source: string; onForget: () => void }) {
  const c = compare(before, now);
  const top = Math.max(1, ...c.rows.map((r) => Math.max(r.was, r.now)));
  return (
    <section aria-labelledby="savings-compare" className="mb-14">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b-2 border-frame pb-3">
        <h2 id="savings-compare" className="display text-3xl">
          {Math.round(c.diff) === 0 ? "The same as before" : c.diff < 0 ? `${money(-c.diff)} a month less` : `${money(c.diff)} a month more`}
        </h2>
        <p className="text-sm text-ink-2">
          {before.source || "The bill before"}: <span className="font-mono tabular-nums">{money(c.was)}</span>. {source || "This one"}:{" "}
          <span className="font-mono tabular-nums">{money(c.now)}</span>.{" "}
          <button type="button" onClick={onForget} className="min-h-9 font-semibold text-ink underline underline-offset-4 hover:text-accent">
            Stop comparing
          </button>
        </p>
      </div>
      <div className="mt-6 grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <div className="space-y-6 leading-relaxed">
          <div>
            <h3 className="font-semibold">Did the finished steps pay off?</h3>
            <p className="mt-1.5 text-ink-2">
              {!c.done
                ? "No step was ticked off on the older bill, so there's nothing to hold it to. Tick steps off as you finish them."
                : c.done.saved > 0
                  ? `The ${c.done.steps.length === 1 ? "step" : `${c.done.steps.length} steps`} you finished should save ${range(c.done.low, c.done.high)} a month. The lines ${c.done.steps.length === 1 ? "it touches" : "they touch"} cost ${money(c.done.saved)} less.`
                  : `The ${c.done.steps.length === 1 ? "step" : `${c.done.steps.length} steps`} you finished should save ${range(c.done.low, c.done.high)} a month, but the lines ${c.done.steps.length === 1 ? "it touches" : "they touch"} cost ${c.done.saved < 0 ? `${money(-c.done.saved)} more` : "the same"}. Either usage grew, or something didn't take.`}
            </p>
            {c.done && <p className="mt-1.5 text-sm text-ink-2">Those lines: {c.done.lines.join(", ")}.</p>}
          </div>
          <div>
            <h3 className="font-semibold">What crept up?</h3>
            {c.crept.length ? (
              <ul className="mt-1.5 space-y-1">
                {c.crept.slice(0, 4).map((r) => (
                  <li key={r.id} className="flex justify-between gap-4">
                    <span>{r.label}</span>
                    <span className="font-mono tabular-nums">
                      +{money(r.diff)}
                      {r.was > 0 && ` (${Math.round((r.diff / r.was) * 100)}%)`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-ink-2">Nothing worth chasing.</p>
            )}
          </div>
          <p className="text-sm text-ink-2">Months differ in length, so a change of a few percent means little. A bill shows what moved, not why.</p>
        </div>
        <ul aria-label="Line by line">
          {LINES.filter((l) => c.rows.some((r) => r.id === l.id)).map((l) => {
            const r = c.rows.find((x) => x.id === l.id)!;
            return (
              <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-line py-2.5 text-sm">
                <span className="font-medium">{l.label}</span>
                <span className="font-mono tabular-nums">
                  {money(r.was)} <span aria-hidden>→</span>
                  <span className="sr-only">to</span> {money(r.now)}{" "}
                  <strong className={cn("inline-block min-w-[5.5rem] text-right", r.diff > 0 && "text-accent")}>{signed(r.diff)}</strong>
                </span>
                <span aria-hidden className="col-span-2 mt-1.5 block space-y-0.5">
                  <span className="block h-1.5 origin-left bg-ink-2/50" style={{ transform: `scaleX(${r.was / top})` }} />
                  <span className="block h-1.5 origin-left bg-accent" style={{ transform: `scaleX(${r.now / top})` }} />
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
