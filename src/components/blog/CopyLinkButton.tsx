"use client";

import { useEffect, useState } from "react";
import { Swap } from "@/components/ui/swap";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";

/** Copies the current page URL; confirms in place using the enterprise Swap micro-interaction. */
export default function CopyLinkButton({ className, iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split("#")[0]);
      setCopied(true);
    } catch {
      /* Clipboard can be blocked (insecure context, permissions); nothing to undo. */
    }
  };

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Link copied" : "Copy link"}
        title={copied ? "Link copied" : "Copy link"}
        className={cn(
          "touch-target inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
      >
        <Swap
          swapped={copied}
          from={<Icon name="link" size={16} />}
          to={<Icon name="check" size={16} className="text-accent-text" />}
        />
        <span className="sr-only" aria-live="polite">
          {copied ? "Link copied" : ""}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "touch-target inline-flex h-9 items-center justify-center rounded-full border border-border/80 bg-card/60 px-3.5 text-small font-medium text-foreground/80 transition-colors hover:border-foreground/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Swap
        swapped={copied}
        from={
          <span className="inline-flex items-center gap-1.5">
            <Icon name="link" size={16} />
            <span>Copy link</span>
          </span>
        }
        to={
          <span className="inline-flex items-center gap-1.5 text-accent-text">
            <Icon name="check" size={16} />
            <span>Link copied</span>
          </span>
        }
      />
    </button>
  );
}
