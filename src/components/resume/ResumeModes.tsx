"use client";

import { useState, type ReactNode } from "react";
import { FileText, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const MODES = [
  { id: "interactive", label: "Interactive", icon: Sparkles },
  { id: "sheet", label: "Sheet", icon: FileText },
] as const;

/**
 * Switches the résumé page between the interactive chapter and the plain sheet. Both stay mounted;
 * printing always uses the sheet, whichever mode is on screen.
 */
export default function ResumeModes({ interactive, sheet, actions }: { interactive: ReactNode; sheet: ReactNode; actions: ReactNode }) {
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("interactive");

  return (
    <>
      <div data-no-print className="mb-12 flex flex-wrap items-center justify-between gap-4">
        <div role="radiogroup" aria-label="Résumé view" className="flex gap-2">
          {MODES.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)} className="chip">
              <m.icon aria-hidden className="size-4" /> {m.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
      <div className={cn("print:hidden", mode !== "interactive" && "hidden")}>{interactive}</div>
      <div className={cn("print:block", mode !== "sheet" && "hidden")}>{sheet}</div>
    </>
  );
}
