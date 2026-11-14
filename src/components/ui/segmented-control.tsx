"use client";

import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { m } from "framer-motion";
import { D2 } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type SegmentOption<T extends string> = {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  /** Small count after the label, e.g. number of roles. */
  count?: number;
};

/** On-screen movement curve (Reactive Resume's `ease-in-out-strong`). */
const SLIDE = { duration: D2, ease: [0.77, 0, 0.175, 1] as const };

/**
 * Reactive Resume's segmented control: a sunken track with a raised pill that slides to the
 * chosen segment. Exposed as tabs (role="tablist") because every use here switches a panel;
 * arrow keys, Home and End move between segments.
 *
 * Pass `idBase` and render panels with `id={`${idBase}-panel-${value}`}` and
 * `aria-labelledby={`${idBase}-tab-${value}`}` to wire up tab/panel relationships.
 */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
  idBase,
  className,
  stretch = false,
}: {
  value: T;
  onChange: (value: T) => void;
  options: SegmentOption<T>[];
  /** Accessible name for the group, e.g. "Experience type". */
  label: string;
  idBase?: string;
  className?: string;
  /** Fill the container width with equal segments. */
  stretch?: boolean;
}) {
  const pillId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = options.findIndex((o) => o.value === value);
    const next =
      e.key === "ArrowRight" ? (i + 1) % options.length
      : e.key === "ArrowLeft" ? (i - 1 + options.length) % options.length
      : e.key === "Home" ? 0
      : e.key === "End" ? options.length - 1
      : -1;
    if (next < 0) return;
    e.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn(
        "relative inline-flex h-9 max-w-full items-stretch gap-0.5 overflow-x-auto rounded-[9px] bg-secondary p-[3px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:bg-background dark:ring-1 dark:ring-border",
        stretch && "flex w-full",
        className,
      )}
    >
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={idBase ? `${idBase}-tab-${o.value}` : undefined}
            aria-controls={idBase ? `${idBase}-panel-${o.value}` : undefined}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "touch-target relative inline-flex min-w-fit items-center justify-center gap-1.5 whitespace-nowrap rounded-[6px] px-3 text-small font-medium outline-none transition-colors duration-quick ease-enter focus-visible:ring-2 focus-visible:ring-ring",
              stretch && "flex-1",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <m.span
                layoutId={pillId}
                transition={SLIDE}
                aria-hidden="true"
                className="absolute inset-0 rounded-[6px] bg-popover shadow-e1 dark:ring-1 dark:ring-border"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {o.icon}
              {o.label}
              {o.count != null && (
                <span className="rounded-full bg-foreground/[0.07] px-1.5 text-micro tabular-nums text-muted-foreground">
                  {o.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
