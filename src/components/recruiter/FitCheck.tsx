"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import FitCells from "@/components/tools/FitCells";
import JobMatch from "@/components/tools/JobMatch";
import { match, MUST_HAVES } from "@/lib/jobmatch";
import { cn } from "@/lib/utils";

const WAYS = [
  ["tick", "Tick the must-haves"],
  ["paste", "Paste the job description"],
] as const;

/** Two ways to ask whether Sahil fits: tick what the role needs, or paste the whole ad. */
export default function FitCheck() {
  const [way, setWay] = useState<"tick" | "paste">("tick");
  return (
    <div>
      <div role="group" aria-label="How to check" className="mb-5 flex flex-wrap gap-3">
        {WAYS.map(([id, name]) => (
          <button key={id} type="button" aria-pressed={way === id} onClick={() => setWay(id)} className={cn("chip", way === id && "!bg-ink !text-paper")}>
            {name}
          </button>
        ))}
      </div>
      {way === "tick" ? <Ticks /> : <JobMatch />}
    </div>
  );
}

function Ticks() {
  const [picked, setPicked] = useState<string[]>(["AWS", "Kubernetes", "Terraform"]);
  // one lookup each, so a tick is answered on its own and in the order it was made
  const answers = useMemo(() => picked.map((name) => ({ name, m: match(name, Date.now()) })), [picked]);
  const have = answers.filter((a) => a.m.have.length).length;
  return (
    <div className="manga-sheet lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="manga-cell p-5 sm:p-8">
        <h3 className="text-lg font-bold">What does the role need?</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {MUST_HAVES.map((name) => {
            const on = picked.includes(name);
            return (
              <li key={name}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked((p) => (on ? p.filter((x) => x !== name) : [name, ...p]))}
                  className={cn(
                    "press min-h-10 rounded-md border-2 border-frame px-3 text-sm font-semibold transition-colors duration-150",
                    on ? "bg-ink text-paper" : "bg-paper hover:bg-panel",
                  )}
                >
                  {name}
                </button>
              </li>
            );
          })}
        </ul>
        {picked.length > 0 && (
          <button type="button" onClick={() => setPicked([])} className="mt-5 min-h-11 font-semibold underline decoration-accent decoration-2 underline-offset-4">
            Clear all
          </button>
        )}
      </div>
      <div className="manga-cell flex flex-col p-5 sm:p-8">
        {picked.length ? (
          <>
            <p aria-live="polite" className="display text-4xl sm:text-5xl">
              {have === picked.length ? (have === 1 ? "I've done that." : `I've done all ${have}.`) : `I've done ${have} of ${picked.length}.`}
            </p>
            <FitCells have={have} total={picked.length} className="mt-5" />
            <ul className="mt-6 border-t-2 border-frame lg:max-h-[26rem] lg:overflow-y-auto" tabIndex={0} aria-label="Answers">
              {answers.map(({ name, m }) => {
                const t = m.have[0];
                return (
                  <li key={name} className="rv-answer flex gap-3 border-b-2 border-frame/15 py-3.5">
                    <span
                      aria-hidden
                      className={cn("mt-0.5 grid size-5 shrink-0 place-items-center border-2 border-frame", t ? "bg-accent text-accent-ink" : "bg-paper")}
                    >
                      {t ? <Check className="size-3.5" strokeWidth={3} /> : <X className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 leading-relaxed">
                      <span className="font-bold">
                        {name}
                        <span className="sr-only">{t ? ": yes" : ": not yet"}</span>
                      </span>{" "}
                      {t ? (
                        <>
                          {t.have!.note}{" "}
                          <Link href={t.have!.proof.href} className="font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">
                            {t.have!.proof.label}
                          </Link>
                        </>
                      ) : (
                        <span className="text-ink-2">{m.miss[0]?.near ? `Not yet. Closest I have: ${m.miss[0].near}` : "Not my field, and nothing close."}</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="speech m-auto max-w-xs text-lg font-semibold">Tick a few and I&apos;ll tell you what I&apos;ve done with each.</p>
        )}
      </div>
    </div>
  );
}
