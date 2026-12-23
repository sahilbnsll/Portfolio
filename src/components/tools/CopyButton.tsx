"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copies text and says so in place. If the browser blocks it, it says that instead. */
export default function CopyButton({
  text,
  label,
  className,
  children,
}: {
  text: string | (() => string);
  /** for screen readers, when the visible words aren't enough ("Copy" next to a code block) */
  label?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(typeof text === "function" ? text() : text);
      setState("done");
    } catch {
      setState("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2200);
  };

  const says = state === "done" ? "Copied" : state === "failed" ? "Copying was blocked" : null;
  return (
    <>
      <button type="button" onClick={copy} className={className ?? "btn-ghost"}>
        {state === "done" ? <Check aria-hidden className="size-4 shrink-0" /> : <Copy aria-hidden className="size-4 shrink-0" />}
        {says ?? children ?? "Copy"}
        {label && !says && <span className="sr-only">{label}</span>}
      </button>
      <span role="status" className="sr-only">
        {says}
      </span>
    </>
  );
}

/** A command or a snippet, with its copy button. */
export function Code({ title, code }: { title: string; code: string }) {
  return (
    <figure className="min-w-0 border-2 border-frame bg-[rgb(var(--term-bg))] text-[rgb(var(--term-fg))]">
      <figcaption className="flex items-center justify-between gap-3 border-b-2 border-[rgb(var(--term-line))] bg-[rgb(var(--term-chrome))] py-1 pl-3 pr-1">
        <span className="text-xs font-semibold text-[rgb(var(--term-fg-2))]">{title}</span>
        <CopyButton
          text={code}
          label={title}
          className="inline-flex min-h-9 items-center gap-1.5 px-2.5 text-xs font-semibold text-[rgb(var(--term-fg))] hover:text-[rgb(var(--term-accent))]"
        />
      </figcaption>
      <pre tabIndex={0} role="region" aria-label={title} className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </figure>
  );
}
