"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/sfx";

export type Artefact = { filename: string; part: string; code: string };

/** Config files from a case study, one tab per file, with a copy button. */
export default function Artefacts({ files }: { files: Artefact[] }) {
  const [at, setAt] = useState(0);
  const [copied, setCopied] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const f = files[at];

  const onKey = (e: KeyboardEvent) => {
    const n = files.length;
    const next = e.key === "ArrowRight" ? (at + 1) % n : e.key === "ArrowLeft" ? (at - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (next === null) return;
    e.preventDefault();
    setAt(next);
    setCopied(false);
    tabs.current[next]?.focus();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(f.code);
      sfx("copy", document.activeElement);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the code is selectable */
    }
  };

  return (
    <div className="comic-panel overflow-hidden rounded-md bg-night text-night-ink">
      <div role="tablist" aria-label="Config files" onKeyDown={onKey} className="flex overflow-x-auto border-b-2 border-[#0b0a09] bg-[#0f0e0d]">
        {files.map((x, i) => (
          <button
            key={x.filename}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`file-${i}`}
            aria-selected={i === at}
            aria-controls="file-panel"
            tabIndex={i === at ? 0 : -1}
            onClick={() => {
              setAt(i);
              setCopied(false);
            }}
            className={cn(
              "min-h-11 shrink-0 border-r border-white/10 px-4 font-mono text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
              i === at ? "bg-night text-term-accent" : "text-night-ink/70 hover:text-night-ink",
            )}
          >
            {x.filename}
          </button>
        ))}
      </div>
      <div id="file-panel" role="tabpanel" aria-labelledby={`file-${at}`}>
        <div className="flex items-center justify-between gap-4 px-4 pt-3">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-night-ink/70">{f.part}</p>
          <button
            type="button"
            onClick={copy}
            className="inline-flex min-h-10 items-center gap-1.5 px-2 font-mono text-xs text-night-ink/80 hover:text-term-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
            <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
        <pre
          tabIndex={0}
          aria-label={`${f.filename}, code`}
          className="max-h-[26rem] overflow-auto p-4 pt-2 font-mono text-[0.8rem] leading-relaxed focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        >
          <code>{f.code}</code>
        </pre>
      </div>
    </div>
  );
}
