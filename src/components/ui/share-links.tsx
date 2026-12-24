"use client";

import { useEffect, useId, useState } from "react";
import { Check, Link2, Mail, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { count } from "@/lib/count";
import { sfx } from "@/lib/sfx";

/**
 * Share a page: LinkedIn, X, WhatsApp, email and copy link. Plain links to each network's own share
 * address (no scripts, no trackers); the copy button falls back to selecting nothing if the
 * clipboard is blocked, and says so.
 */
export default function ShareLinks({
  url,
  title,
  label = "Share",
  className,
}: {
  /** Absolute URL of the page to share. */
  url: string;
  title: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  const labelId = useId();
  // a phone's own share sheet reaches every app on it
  const [sheet, setSheet] = useState(false);
  useEffect(() => setSheet(typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches), []);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const targets = [
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, glyph: "in" },
    { name: "X", href: `https://x.com/intent/post?url=${u}&text=${t}&via=sahilbansalll`, glyph: "𝕏" },
    { name: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`, glyph: "wa" },
  ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      sfx("copy", document.activeElement);
      setCopied("ok");
      count("share");
    } catch {
      setCopied("fail");
    }
    window.setTimeout(() => setCopied("idle"), 2200);
  };

  const chip =
    "inline-flex size-10 items-center justify-center border-2 border-frame bg-paper font-mono text-xs font-bold text-ink press shadow-[2px_2px_0_rgb(var(--shade))] hover:bg-accent hover:text-accent-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  return (
    <div
      role="group"
      onClick={(e) => (e.target as Element).closest("a") && count("share")}
      aria-labelledby={labelId} className={cn("flex flex-wrap items-center gap-2", className)}>
      <p id={labelId} className="eyebrow mr-1">
        {label}
      </p>
      <ul className="flex flex-wrap items-center gap-2">
        {sheet && (
          <li>
            <button
              type="button"
              className={cn(chip, "w-auto gap-1.5 px-3")}
              onClick={() =>
                navigator.share({ url, title }).then(
                  () => count("share"),
                  () => {}, // closed without sharing
                )
              }
            >
              <Share2 className="size-4" aria-hidden /> Share
            </button>
          </li>
        )}
        {targets.map((s) => (
          <li key={s.name}>
            <a href={s.href} target="_blank" rel="noopener noreferrer" className={chip} title={`Share on ${s.name}`}>
              <span aria-hidden>{s.glyph}</span>
              <span className="sr-only">Share on {s.name} (opens in a new tab)</span>
            </a>
          </li>
        ))}
        <li>
          <a href={`mailto:?subject=${t}&body=${encodeURIComponent(`${title}\n\n${url}`)}`} className={chip} title="Share by email">
            <Mail className="size-4" aria-hidden />
            <span className="sr-only">Share by email</span>
          </a>
        </li>
        <li>
          <button type="button" onClick={copy} className={cn(chip, "w-auto gap-1.5 px-3")}>
            {copied === "ok" ? <Check className="icon-swap size-4 text-ok" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
            <span>{copied === "ok" ? "Copied" : copied === "fail" ? "Copy failed" : "Copy link"}</span>
          </button>
        </li>
      </ul>
      <span role="status" className="sr-only">
        {copied === "ok" ? "Link copied" : copied === "fail" ? "Could not copy the link" : ""}
      </span>
    </div>
  );
}
