"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { sfx } from "@/lib/sfx";
import { cn } from "@/lib/utils";

/** Copies plain text for someone to paste into a message or a hiring system. */
export default function CopyText({ text, label, className }: { text: string; label: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={cn("btn-ghost", className)}
      onClick={async (e) => {
        const at = e.currentTarget;
        try {
          await navigator.clipboard.writeText(text);
          sfx("copy", at);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2500);
        } catch {
          window.prompt("Copy this:", text);
        }
      }}
    >
      {copied ? <Check className="icon-swap size-4 text-ok" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}
