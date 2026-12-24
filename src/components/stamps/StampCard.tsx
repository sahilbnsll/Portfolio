"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { clearStamps, readStamps, STAMP_EVENT, type Stamps } from "@/lib/stamps";
import { cn } from "@/lib/utils";

export type Shelf = { name: string; how: string; items: { href: string; title: string }[] };
const day = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** The collector's card: every stampable page, inked in once it's finished. */
export default function StampCard({ shelves }: { shelves: Shelf[] }) {
  const [got, setGot] = useState<Stamps>({});
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    const load = () => setGot(readStamps());
    load();
    window.addEventListener(STAMP_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(STAMP_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);
  const total = shelves.reduce((n, s) => n + s.items.length, 0);
  const n = shelves.reduce((c, s) => c + s.items.filter((i) => got[i.href]).length, 0);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-b-[3px] border-frame pb-6">
        <p className="display text-[clamp(3rem,9vw,6rem)] tabular-nums">
          {n} <span className="font-sans text-xl font-semibold text-ink-2 sm:text-2xl">of {total} stamps</span>
        </p>
        <p className="max-w-sm leading-relaxed text-ink-2">
          {n === 0
            ? "None yet. Read something to the end and it stamps itself."
            : n === total
              ? "Every one. You've read more of this site than anyone I know. Say hello."
              : "Kept in this browser only, so another device starts again."}
        </p>
      </div>
      {shelves.map((s) => (
        <section key={s.name} aria-label={s.name} className="mt-12">
          <h2 className="display text-3xl">{s.name}</h2>
          <p className="mt-1 text-ink-2">{s.how}</p>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {s.items.map((i, k) => {
              const at = got[i.href];
              return (
                <li key={i.href} className="flex">
                  <Link
                    href={i.href}
                    className={cn(
                      "group relative flex min-h-40 w-full flex-col justify-end overflow-hidden border-2 p-3.5 transition-colors",
                      at ? "border-frame bg-paper" : "border-dashed border-frame/40 hover:border-solid hover:border-frame",
                    )}
                  >
                    {at ? (
                      <span
                        className={cn(
                          "absolute right-3 top-3 grid size-[4.75rem] place-items-center rounded-full border-[3px] border-accent text-center leading-none text-accent",
                          ["-rotate-12", "rotate-6", "-rotate-6", "rotate-12"][k % 4],
                        )}
                      >
                        <span>
                          <span className="display block text-lg italic">Read</span>
                          <span className="mt-1 block text-xs font-bold">{day(at)}</span>
                        </span>
                      </span>
                    ) : (
                      <span className="sr-only">Not stamped yet: </span>
                    )}
                    <span
                      className={cn(
                        "line-clamp-4 text-sm font-semibold leading-snug group-hover:underline group-hover:underline-offset-4",
                        !at && "text-ink-2",
                      )}
                    >
                      {i.title}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {n > 0 && (
        <div className="mt-12">
          {asking ? (
            <p className="flex flex-wrap items-center gap-4">
              Throw away all {n}?
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  clearStamps();
                  setAsking(false);
                }}
              >
                Yes, start again
              </button>
              <button type="button" className="btn-ghost" onClick={() => setAsking(false)}>
                Keep them
              </button>
            </p>
          ) : (
            <button type="button" className="min-h-11 font-semibold underline underline-offset-4 hover:text-accent" onClick={() => setAsking(true)}>
              Start a new card
            </button>
          )}
        </div>
      )}
    </div>
  );
}
