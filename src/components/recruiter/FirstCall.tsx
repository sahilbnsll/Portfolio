"use client";

import { useState } from "react";
import Image from "@/components/ui/image";
import type { Fact } from "@/lib/recruiter";
import { cn } from "@/lib/utils";

/**
 * The first screening call, as a comic panel: every answer is in the list, and asking about one makes
 * Sahil say it in full. On small screens the full answer opens under its row instead of in the bubble.
 */
export default function FirstCall({ facts }: { facts: Fact[] }) {
  const [asked, setAsked] = useState<number | null>(null);
  const hello = "Ask me what you'd ask on a first call.";
  return (
    <>
      <div className="manga-cell rv-portrait !bg-flood lg:row-span-2 lg:row-start-1">
        <span aria-hidden className="halftone absolute inset-0" />
        <Image
          src="/img/portrait-cutout.png"
          alt="Sahil Bansal in a maroon blazer"
          width={900}
          height={1285}
          priority
          sizes="(min-width: 1024px) 520px, 80vw"
          className="rv-figure"
        />
        <p aria-live="polite" className="speech rv-bubble">
          <span className="lg:hidden">{hello}</span>
          <span key={asked} className="rv-says hidden lg:block">
            {asked === null ? hello : facts[asked].says}
          </span>
        </p>
      </div>
      <div className="manga-cell">
        <ul className="grid sm:grid-cols-2">
          {facts.map((f, i) => (
            <li key={f.label} className="rv-fact">
              <button
                type="button"
                aria-expanded={asked === i}
                onClick={() => setAsked(asked === i ? null : i)}
                className={cn(
                  "group flex h-full w-full flex-col items-start px-5 py-3 text-left transition-colors duration-150",
                  asked === i ? "bg-ink text-paper" : "hover:bg-panel",
                )}
              >
                <span className={cn("text-sm", asked === i ? "text-paper/80" : "text-ink-2")}>{f.label}</span>
                <span className="font-bold leading-snug">{f.value}</span>
                {asked === i && <span className="mt-1.5 leading-snug lg:hidden">{f.says}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
