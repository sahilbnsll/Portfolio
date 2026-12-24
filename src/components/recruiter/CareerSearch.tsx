"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import Image from "@/components/ui/image";
import CareerLine from "@/components/recruiter/CareerLine";
import Highlight from "@/components/resume/Highlight";
import { FILTERS, mentions } from "@/lib/resume-terms";
import type { Role } from "@/lib/recruiter";
import { cn } from "@/lib/utils";

export type Work = { name: string; href: string; result: string; text: string };

/**
 * The whole career behind one search. Pick a technology (each says how many lines mention it) or type
 * anything, and the timeline gives way to the lines that match, by job, with the case studies on it.
 */
export default function CareerSearch({ roles, work, from, to }: { roles: Role[]; work: Work[]; from: number; to: number }) {
  const [term, setTerm] = useState("");
  const total = roles.reduce((n, r) => n + r.did.length, 0);
  const counts = useMemo(() => FILTERS.map((f) => [f, roles.reduce((n, r) => n + r.did.filter((d) => mentions(d, f)).length, 0)] as const).filter(([, n]) => n > 0), [roles]);
  const q = term.trim();
  const found = q.length > 1 ? roles.map((r) => ({ role: r, lines: r.did.filter((d) => mentions(d, q)) })).filter((x) => x.lines.length) : null;
  const matched = found?.reduce((n, x) => n + x.lines.length, 0) ?? 0;
  const cases = found ? work.filter((w) => mentions(w.text, q)) : [];

  return (
    <div>
      <div className="mb-10 flex flex-wrap items-center gap-2.5">
        <label className="relative w-full sm:w-64">
          <span className="sr-only">Search my experience</span>
          <Search aria-hidden className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-2" />
          <input
            type="text"
            inputMode="search"
            autoComplete="off"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search my experience"
            className="field h-11 w-full !pl-9 !pr-10"
          />
          {term && (
            <button type="button" onClick={() => setTerm("")} aria-label="Clear the search" className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center text-ink-2 hover:text-ink">
              <X className="size-4" aria-hidden />
            </button>
          )}
        </label>
        {counts.map(([f, n]) => (
          <button key={f} type="button" aria-pressed={term === f} onClick={() => setTerm(term === f ? "" : f)} className="chip gap-1.5">
            {f} <span className="tabular-nums opacity-70">{n}</span>
          </button>
        ))}
      </div>
      <p role="status" className={cn("mb-4 font-semibold", !found && "sr-only")}>
        {found ? (matched ? `${matched} of ${total} lines, at ${found.length} of ${roles.length} jobs` : `Nothing in my work history about “${q}”.`) : ""}
      </p>
      {!found ? (
        <CareerLine roles={roles} from={from} to={to} />
      ) : (
        <>
          <ol className="border-t-2 border-frame">
            {found.map(({ role, lines }) => (
              <li key={role.company + role.start} className="rv-open grid gap-x-6 gap-y-3 border-b-2 border-frame/15 py-6 sm:grid-cols-[13rem_minmax(0,1fr)]">
                <div className="flex items-start gap-3">
                  {role.logo && (
                    <span className="grid size-11 shrink-0 place-items-center overflow-hidden border-2 border-[#15171a] bg-[#fdfaf3]">
                      <Image src={role.logo} alt="" width={44} height={44} className="size-full object-contain p-1" />
                    </span>
                  )}
                  <p className="leading-snug">
                    <b>{role.short}</b>
                    <span className="block text-sm text-ink-2">
                      {role.start === role.end ? role.start : `${role.start} to ${role.end}`}
                    </span>
                  </p>
                </div>
                <ul className="max-w-prose space-y-2 leading-relaxed">
                  {lines.map((d) => (
                    <li key={d}>
                      <Highlight text={d} filters={[q]} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          {cases.length > 0 && (
            <div className="mt-8">
              <h3 className="display text-2xl">Case studies on it</h3>
              <ul className="mt-4 grid gap-x-10 sm:grid-cols-2">
                {cases.slice(0, 6).map((c) => (
                  <li key={c.href} className="border-b-2 border-frame/15 py-3 leading-snug">
                    <Link href={c.href} className="font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">
                      {c.name}
                    </Link>
                    <span className="block text-sm text-ink-2">{c.result}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
