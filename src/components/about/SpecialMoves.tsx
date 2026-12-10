"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The character's move list, like a fighting game's. Every move is a result from a case study,
 * with its number and steps as the case study (or the résumé) states them, and links to that case
 * study: no move the work can't back up.
 */
const MOVES = [
  {
    name: "ClickOps → Code!",
    combo: "import · plan · review · apply",
    text: "Moves a whole AWS estate out of the console and into reviewed Terraform: recovery 40% faster, and nothing changes without a plan someone has read.",
    href: "/projects/iac-migration",
  },
  {
    name: "Five-Nines Guard!",
    combo: "isolate tenants · automate onboarding",
    text: "Holds a multi-tenant platform at 99.99% for 500+ merchants, with a new tenant live in under five minutes.",
    href: "/projects/merchant-platform",
  },
  {
    name: "Bill Breaker!",
    combo: "rightsize · Spot · Savings Plans",
    text: "Takes $40K a year off the AWS bill without taking anything down.",
    href: "/projects/merchant-platform",
  },
  {
    name: "Pipeline Rush!",
    combo: "parallelise · cache · ship",
    text: "Turns weekly releases into daily ones, with pipelines 30% faster on parallel test matrices and shared caches.",
    href: "/projects/cicd-optimization",
  },
  {
    name: "Silent Switch!",
    combo: "carry the password hashes · cut over",
    text: "Moves 1,000+ users to a new Auth0 tenant with no forced password resets, and finds a hidden Cognito layer worth $15K a year on the way.",
    href: "/projects/auth0-migration",
  },
  {
    name: "Signal Sight!",
    combo: "latency · traffic · errors · saturation",
    text: "Golden-signal dashboards and alerts routed by severity: incidents spotted 60% sooner.",
    href: "/projects/observability-platform",
  },
] as const;

export default function SpecialMoves() {
  const [i, setI] = useState(0);
  const move = MOVES[i];

  return (
    <div className="flex h-full flex-col">
      <p className="comic-caption self-start">
        Special move {i + 1} / {MOVES.length}
      </p>
      <div aria-live="polite" className="flex-1">
        <p key={move.name} className="sfx move-in mt-5 text-[clamp(1.9rem,4vw,2.6rem)]">
          {move.name}
        </p>
        <p className="mt-3 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-ink-3">{move.combo}</p>
        <p className="mt-3 max-w-sm text-sm text-ink-2">
          {move.text}{" "}
          <Link href={move.href} className="font-semibold text-accent underline underline-offset-4">
            See it used
          </Link>
        </p>
      </div>
      {/* the move list */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <ul aria-label="Move list" className="flex flex-wrap gap-1.5">
          {MOVES.map((m, n) => (
            <li key={m.name}>
              <button
                type="button"
                onClick={() => setI(n)}
                aria-pressed={n === i}
                aria-label={m.name.replace(/!$/, "")}
                title={m.name}
                className={cn(
                  "grid size-8 place-items-center border-2 border-frame font-mono text-xs font-bold transition-colors",
                  n === i ? "bg-accent text-accent-ink shadow-[2px_2px_0_rgb(var(--frame))]" : "bg-paper text-ink-2 hover:text-ink",
                )}
              >
                {n + 1}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setI((n) => (n + 1) % MOVES.length)}
          className="ml-auto min-h-8 border-2 border-frame bg-paper px-3 font-mono text-[0.68rem] font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-accent hover:text-accent-ink"
        >
          Next move →
        </button>
      </div>
    </div>
  );
}
