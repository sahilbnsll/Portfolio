"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import type { SkillGroup } from "@/lib/recruiter";
import { cn } from "@/lib/utils";

/** Every skill by depth. Point at one and the panel beside it says what it was used for; on small screens it opens under the skill. */
export default function SkillProof({ groups }: { groups: SkillGroup[] }) {
  const [name, setName] = useState(groups[0].skills[0].name);
  const group = groups.find((g) => g.skills.some((s) => s.name === name))!;
  const skill = group.skills.find((s) => s.name === name)!;
  const note = (
    <>
      <span className="block text-sm text-ink-2">{group.title}</span>
      <span className="display block text-3xl">{skill.name}</span>
      <span className="mt-3 block leading-relaxed">{skill.note}</span>
      {skill.work.length > 0 && (
        <span className="mt-4 flex flex-col items-start gap-1">
          {skill.work.map((w) => (
            <Link
              key={w.href}
              href={w.href}
              className="inline-flex min-h-9 items-center font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
            >
              {w.name}
            </Link>
          ))}
        </span>
      )}
    </>
  );
  return (
    <div className="manga-sheet lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="manga-cell p-5 sm:p-8">
        {groups.map((g) => (
          <div key={g.title} className="border-frame/15 [&+&]:mt-7 [&+&]:border-t-2 [&+&]:pt-6">
            <h3 className="text-lg font-bold">
              {g.title} <span className="font-normal text-ink-2">{g.says}</span>
            </h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {g.skills.map((s) => (
                <Fragment key={s.name}>
                  <li>
                    <button
                      type="button"
                      aria-pressed={s.name === name}
                      onClick={() => setName(s.name)}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setName(s.name)}
                      className={cn(
                        "min-h-10 rounded-md border-2 px-3 text-sm font-semibold transition-colors duration-150",
                        s.name === name
                          ? "border-frame bg-accent text-accent-ink"
                          : g.missing
                            ? "border-dashed border-frame/60 hover:bg-panel"
                            : "border-frame hover:bg-panel",
                      )}
                    >
                      {s.name}
                    </button>
                  </li>
                  {s.name === name && <li className="rv-answer basis-full border-2 border-frame bg-panel p-4 lg:hidden">{note}</li>}
                </Fragment>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="manga-cell hidden lg:block">
        <span aria-hidden className="halftone absolute inset-0 opacity-40" />
        <p aria-live="polite" className="relative p-5 sm:p-8 lg:sticky lg:top-32">
          {note}
        </p>
      </div>
    </div>
  );
}
