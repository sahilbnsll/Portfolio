"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FileUp } from "lucide-react";
import { importCommand, MAX_IMPORT_BYTES, parseBill, type Imported } from "@/lib/savings-import";
import { cn } from "@/lib/utils";
import { Code } from "./CopyButton";

/**
 * "Use my real bill": the command that gets it from AWS on one side, and a place to drop or paste
 * the answer on the other. The file is read by lib/savings-import.ts in this tab; nothing is uploaded.
 */
export default function BillImport({ onBill, current }: { onBill: (bill: Imported, compare: boolean) => void; current?: string }) {
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [newer, setNewer] = useState(true);
  const [over, setOver] = useState(false);
  const [command, setCommand] = useState("");
  const file = useRef<HTMLInputElement>(null);
  // the dates in it depend on today, which the server's copy of the page can't know
  useEffect(() => setCommand(importCommand(new Date())), []);

  const read = (t: string) => {
    const r = parseBill(t);
    if (r.ok) {
      setError("");
      setText("");
      onBill(r.bill, Boolean(current) && newer);
    } else setError(r.error);
  };
  const open = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_IMPORT_BYTES) return setError("This file is over 8 MB. Export one to three months, by month rather than by day.");
    try {
      read(await f.text());
    } catch {
      setError("The browser couldn't open this file. Paste its contents instead.");
    }
  };

  return (
    <div className="manga-sheet lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="manga-cell min-w-0 space-y-4 p-5 sm:p-7">
        <h2 className="display text-2xl">Get it from AWS</h2>
        <p className="text-sm leading-relaxed text-ink-2">
          Open{" "}
          <a
            href="https://console.aws.amazon.com/cloudshell/home"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-ink"
          >
            CloudShell<span className="sr-only"> (opens in a new tab)</span>
          </a>{" "}
          in the account that pays the bill and run this. It only reads costs, and AWS charges one cent for it. Then download{" "}
          <code className="font-mono text-[0.85em]">bill.json</code> from the Actions menu.
        </p>
        <Code title="Last month's bill" code={command || importCommand(new Date(0))} />
        <details className="group text-sm">
          <summary className="cursor-pointer py-1 font-semibold underline decoration-2 underline-offset-4 hover:text-accent">
            Rather click than type?
          </summary>
          <p className="mt-2 leading-relaxed text-ink-2">
            In Cost Explorer, group by <strong className="font-semibold text-ink">Service</strong>, set the granularity to{" "}
            <strong className="font-semibold text-ink">Monthly</strong> and choose Download as CSV. That works too, but it can&apos;t show volume
            types, idle IPs or Graviton, so more of the plan stays an assumption.
          </p>
        </details>
      </div>
      <form
        className="manga-cell flex min-w-0 flex-col gap-4 p-5 sm:p-7"
        onSubmit={(e) => {
          e.preventDefault();
          read(text);
        }}
      >
        <h2 className="display text-2xl">Drop it here</h2>
        {current && (
          <label className="flex items-start gap-3 text-sm leading-relaxed">
            <input type="checkbox" checked={newer} onChange={(e) => setNewer(e.target.checked)} className="mt-0.5 shrink-0" />
            <span>
              <strong className="font-semibold">Compare it with {current}.</strong> <span className="text-ink-2">See what your finished steps saved and what crept up. Untick to start over.</span>
            </span>
          </label>
        )}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void open(e.dataTransfer.files[0]);
          }}
          className={cn(
            "flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-frame px-4 py-5 text-center text-sm transition-colors hover:bg-panel has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
            over && "bg-accent/15",
          )}
        >
          <FileUp aria-hidden className="size-6 text-accent" />
          <span>
            <strong className="font-semibold">Choose bill.json or a CSV</strong>
            <span className="text-ink-2">, or drop it on this box</span>
          </span>
          <input
            ref={file}
            type="file"
            accept=".json,.csv,.txt,application/json,text/csv"
            className="sr-only"
            onChange={(e) => {
              void open(e.target.files?.[0]);
              e.target.value = ""; // the same file can be chosen again after a fix
            }}
          />
        </label>
        <div className="flex grow flex-col">
          <label htmlFor={`${id}-paste`} className="text-sm font-semibold">
            Or paste what it says
          </label>
          <textarea
            id={`${id}-paste`}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
            spellCheck={false}
            rows={4}
            aria-invalid={Boolean(error)}
            aria-describedby={`${id}-safe${error ? ` ${id}-error` : ""}`}
            className="mt-2 w-full grow resize-y rounded-md border-2 border-frame bg-paper px-3 py-2 font-mono text-xs"
          />
        </div>
        {error && (
          <p id={`${id}-error`} role="alert" className="border-2 border-accent px-3 py-2 text-sm font-medium">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="submit" disabled={!text.trim()} className="btn-primary disabled:pointer-events-none disabled:opacity-50">
            Read my bill
          </button>
          <p id={`${id}-safe`} className="min-w-[14rem] flex-1 text-xs leading-relaxed text-ink-2">
            It is read in this tab and never uploaded.
          </p>
        </div>
      </form>
    </div>
  );
}
