"use client";

/**
 * ContactCards: the contact row of the site in one component.
 *
 *   - a copy-email button that never leaves the page (clipboard API, then an
 *     `execCommand` fallback, then it shows the address to copy by hand)
 *   - a GitHub icon whose card carries a year of contributions
 *   - any other links, each with its own card
 *
 * Moving between icons cross-fades the cards in the direction you travel while
 * the container morphs between their sizes, so the row reads as one object.
 *
 * Adapted from the 21st.dev "contact-cards" component for this portfolio:
 *  - Tailwind 3 syntax (`ring-1`, `[transition-duration:400ms]`, explicit timing functions)
 *  - shadcn tokens (`bg-popover`, `ring-border`, `text-muted-foreground`) for light and dark
 *  - contribution data comes from the server (the same validated GitHub calendar as
 *    the skyline), including GitHub's own 0-4 levels; no third-party fetch in the browser
 *  - cards open on mouse hover or keyboard focus only, so taps on phones just follow the link
 *  - Escape or moving focus out of the row closes the card
 *  - emerald contribution scale to match the rest of the site
 */

import {
  Fragment,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Swap } from "@/components/ui/swap";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";

export type ContributionDay = {
  /** ISO date, `YYYY-MM-DD`. */
  date: string;
  count: number;
  /** 0-4. Derived from `count` when omitted. */
  level?: 0 | 1 | 2 | 3 | 4;
};

export type ContactLink = {
  label: string;
  href: string;
  icon: ReactNode;
  /** Shown above the row while this link is hovered or focused. Give it a fixed width. */
  card: ReactNode;
};

type Props = {
  /** Adds the copy button. Copying happens in place: no mailto, no navigation. */
  email?: string;
  /** Adds the GitHub icon and its card. Without `days` the card shows the profile only. */
  github?: {
    username: string;
    /** Defaults to github.com/<username>. */
    url?: string;
    days?: ContributionDay[];
    /** Total for the period; defaults to the sum of `days`. */
    total?: number;
    avatar?: ReactNode;
    /** Display name and bio, as shown on the GitHub profile. */
    name?: string;
    bio?: string;
  };
  /** Extra links, rendered after GitHub. */
  links?: ContactLink[];
  labels?: { copy?: string; copied?: string; contributions?: string };
  locale?: string;
  className?: string;
  emailClassName?: string;
};

// GitHub's own contribution palette, so the card reads exactly like github.com in both themes.
const LEVELS = [
  "bg-[#ebedf0] dark:bg-[#161b22]",
  "bg-[#9be9a8] dark:bg-[#0e4429]",
  "bg-[#40c463] dark:bg-[#006d32]",
  "bg-[#30a14e] dark:bg-[#26a641]",
  "bg-[#216e39] dark:bg-[#39d353]",
];

const EASE = "[transition-timing-function:cubic-bezier(0.32,0.72,0,1)]";

const KEYFRAMES = `
@keyframes cc-in {
  from { opacity: 0; transform: translateX(calc(var(--cc-dir, 1) * 56px)) scale(0.97); filter: blur(6px); }
}
@keyframes cc-out {
  to { opacity: 0; transform: translateX(calc(var(--cc-dir, 1) * -56px)) scale(0.97); filter: blur(6px); }
}`;

export default function ContactCards({
  email,
  github,
  links = [],
  labels,
  locale,
  className,
  emailClassName,
}: Props) {
  const [open, setOpen] = useState(false);
  /** Cards are built on the first open, not in every page load (the GitHub one alone is a year of
   *  day cells), and then stay mounted so closing can fade them out. */
  const [built, setBuilt] = useState(false);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  /** The card being replaced, kept mounted until its exit animation ends. */
  const [outgoing, setOutgoing] = useState<{ index: number; direction: number; key: number }>();
  const [entryKey, setEntryKey] = useState(0);
  const [box, setBox] = useState({ left: 0, width: 0, height: 0 });
  /** The first card appears in place; only later ones morph from the previous size. */
  const [morphing, setMorphing] = useState(false);

  const groupRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const items: ContactLink[] = [
    ...(github
      ? [
          {
            label: "GitHub",
            href: github.url ?? `https://github.com/${github.username}`,
            icon: <GithubIcon />,
            card: (
              <GithubCard
                github={github}
                locale={locale}
                contributionsLabel={labels?.contributions ?? "contributions in the last year"}
              />
            ),
          },
        ]
      : []),
    ...links,
  ];

  useLayoutEffect(() => {
    const content = contentRef.current;
    const link = linkRefs.current[index];
    if (!open || !content || !link) return;
    setBox({
      left: link.offsetLeft + link.offsetWidth / 2,
      width: content.offsetWidth,
      height: content.offsetHeight,
    });
  }, [open, index]);

  // `animationend` never fires while the tab is hidden or motion is reduced,
  // so the leaving card is dropped on a timer as well.
  useEffect(() => {
    if (!outgoing) return;
    const timeout = setTimeout(() => setOutgoing(undefined), 400);
    return () => clearTimeout(timeout);
  }, [outgoing]);

  function close() {
    setOpen(false);
    setOutgoing(undefined);
    setMorphing(false);
  }

  function handleEnter(next: number) {
    if (open && next === index) return;
    if (open) {
      setOutgoing({ index, direction: Math.sign(next - index) || 1, key: entryKey });
      setDirection(Math.sign(next - index) || 1);
    }
    setMorphing(open);
    setIndex(next);
    setEntryKey((key) => key + 1);
    setBuilt(true);
    setOpen(true);
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <style>{KEYFRAMES}</style>

      {email && <CopyEmailButton email={email} labels={labels} className={emailClassName} />}

      <div
        ref={groupRef}
        className="relative flex"
        onMouseLeave={close}
        onBlur={(event) => {
          if (!groupRef.current?.contains(event.relatedTarget as Node | null)) close();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") close();
        }}
      >
        {items.map((item, itemIndex) => (
          <a
            key={item.label}
            ref={(node) => {
              linkRefs.current[itemIndex] = node;
            }}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${item.label} (opens in a new tab)`}
            // Mouse only: on touch screens a tap should simply follow the link.
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") handleEnter(itemIndex);
            }}
            onFocus={() => handleEnter(itemIndex)}
            className="relative z-10 rounded-full p-2 text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {item.icon}
          </a>
        ))}

        <div
          aria-hidden={!open}
          // `contain: paint` keeps the rounded clip on the compositor: the cards animate
          // with a blur filter, and without it Chrome can paint the filtered layer
          // outside the rounded corners while the container is morphing.
          style={{ left: box.left, width: box.width, height: box.height, contain: "paint" }}
          className={cn(
            "absolute bottom-[calc(100%+0.5rem)] z-30 flex origin-bottom items-end overflow-hidden rounded-3xl bg-popover text-popover-foreground shadow-2xl ring-1 ring-border",
            morphing
              ? cn("transition-[left,width,height,opacity,transform] [transition-duration:400ms]", EASE)
              : "transition-[opacity,transform] duration-200 ease-out",
            open
              ? "-translate-x-1/2 scale-100 opacity-100"
              : "pointer-events-none -translate-x-1/2 translate-y-1 scale-[0.97] opacity-0",
          )}
        >
          {outgoing && (
            <div
              key={`out-${outgoing.key}`}
              onAnimationEnd={(event) => {
                if (event.target === event.currentTarget) setOutgoing(undefined);
              }}
              style={
                {
                  "--cc-dir": outgoing.direction,
                  animation: "cc-out 0.35s cubic-bezier(0.32,0.72,0,1) forwards",
                } as React.CSSProperties
              }
              className="absolute"
            >
              {items[outgoing.index]?.card}
            </div>
          )}
          <div
            key={`in-${entryKey}`}
            ref={contentRef}
            style={
              {
                "--cc-dir": direction,
                animation: morphing ? "cc-in 0.4s cubic-bezier(0.32,0.72,0,1) backwards" : undefined,
              } as React.CSSProperties
            }
            className="absolute"
          >
            {built && items[index]?.card}
          </div>
        </div>

        {/* Pointer bridge, so the card stays open while moving towards it. */}
        <div aria-hidden="true" className="absolute inset-0 -top-2" />
      </div>
    </div>
  );
}

/**
 * Copies without ever leaving the page: the async clipboard first, then the
 * legacy `execCommand` path (it still works where the clipboard API is blocked),
 * and if both fail the button shows the address so it can be copied by hand.
 */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* keep going */
  }
  try {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.append(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    return copied;
  } catch {
    return false;
  }
}

export function CopyEmailButton({
  email,
  labels,
  className,
}: {
  email: string;
  labels?: { copy?: string; copied?: string };
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timeout.current), []);

  async function copy() {
    const copied = await copyText(email);
    setState(copied ? "copied" : "manual");
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setState("idle"), copied ? 3000 : 8000);
  }

  const label = labels?.copy ?? "Copy email";
  const copiedLabel = labels?.copied ?? "Email copied";

  return (
    <button
      type="button"
      onClick={copy}
      title={email}
      className={cn(
        "touch-target relative inline-flex h-9 cursor-pointer items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium text-foreground shadow-sm transition-[background-color,border-color,transform] duration-quick ease-enter hover:bg-accent active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Swap
        swapped={state !== "idle"}
        from={
          <span className="inline-flex items-center gap-2">
            <Icon name="mail" size={16} />
            {label}
          </span>
        }
        to={
          <span aria-live="polite" className="inline-flex items-center gap-2 text-accent-text">
            {state === "copied" && <Icon name="check" size={16} className="text-accent-text" />}
            {state === "manual" ? <span className="select-all">{email}</span> : copiedLabel}
          </span>
        }
      />
    </button>
  );
}

function GithubCard({
  github,
  locale,
  contributionsLabel,
}: {
  github: NonNullable<Props["github"]>;
  locale?: string;
  contributionsLabel: string;
}) {
  const days = github.days ?? [];
  const total = github.total ?? days.reduce((sum, day) => sum + day.count, 0);
  const href = github.url ?? `https://github.com/${github.username}`;

  return (
    // Mirrors GitHub's profile hovercard. The whole card opens the profile.
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={-1}
      className="flex w-[min(23rem,calc(100vw-4rem))] flex-col p-4 font-[system-ui,-apple-system,'Segoe_UI',sans-serif]"
    >
      <div className="flex items-start gap-3">
        {github.avatar ?? (
          <span className="block size-12 shrink-0 rounded-full bg-gradient-to-br from-accent-soft to-primary" />
        )}
        <div className="flex min-w-0 flex-col">
          {github.name && <span className="text-base font-semibold leading-tight text-foreground">{github.name}</span>}
          <span className="text-sm text-muted-foreground">{github.username}</span>
        </div>
      </div>
      {github.bio && <p className="mt-3 text-sm text-foreground/90">{github.bio}</p>}

      {days.length > 0 ? (
        <div className="mt-4 border-t border-border/70 pt-3">
          <p className="mb-2.5 text-small text-foreground/90">
            <span className="font-semibold">{total.toLocaleString(locale)}</span> {contributionsLabel}
          </p>
          <ContributionGraph days={days} locale={locale} />
          <div className="mt-2 flex items-center justify-end gap-1 text-micro text-muted-foreground">
            <span className="mr-1">Less</span>
            {LEVELS.map((level) => (
              <span key={level} className={cn("size-2.5 rounded-[2px]", level)} aria-hidden="true" />
            ))}
            <span className="ml-1">More</span>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">View profile on GitHub</p>
      )}
    </a>
  );
}

/** A year of activity in a 7-row grid, with a tooltip that stays inside the card. */
export function ContributionGraph({
  days,
  locale,
  className,
}: {
  days: ContributionDay[];
  locale?: string;
  className?: string;
}) {
  const [hovered, setHovered] = useState<{ day: ContributionDay; left: number; top: number }>();
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const weeks = useMemo(() => {
    if (days.length === 0) return [];
    const result: (ContributionDay | undefined)[][] = [];
    let week: (ContributionDay | undefined)[] = Array.from({
      length: new Date(`${days[0].date}T00:00:00Z`).getUTCDay(),
    });
    for (const day of days) {
      week.push(day);
      if (week.length === 7) {
        result.push(week);
        week = [];
      }
    }
    if (week.length > 0) result.push([...week, ...Array.from<undefined>({ length: 7 - week.length })]);
    return result;
  }, [days]);

  const formatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }),
    [locale],
  );

  const containerWidth = containerRef.current?.clientWidth ?? 0;
  const tooltipWidth = tooltipRef.current?.clientWidth ?? 0;
  const left = hovered
    ? Math.min(Math.max(hovered.left, tooltipWidth / 2), containerWidth - tooltipWidth / 2)
    : 0;

  return (
    <div
      ref={containerRef}
      onPointerOver={(event) => {
        const target = event.target as HTMLElement;
        const { date, count } = target.dataset;
        if (!date) return setHovered(undefined);
        setHovered({
          day: { date, count: Number(count) },
          left: target.offsetLeft + target.offsetWidth / 2,
          top: target.offsetTop,
        });
      }}
      onPointerLeave={() => setHovered(undefined)}
      className={cn("relative flex w-full flex-col gap-2", className)}
    >
      <div
        className="grid grid-flow-col grid-rows-7 gap-[1.5px]"
        style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
      >
        {weeks.map((week, weekIndex) => (
          <Fragment key={weekIndex}>
            {week.map((day, dayIndex) => (
              <div
                key={dayIndex}
                data-date={day?.date}
                data-count={day?.count}
                className={cn(
                  "aspect-square w-full rounded-[1.5px]",
                  day ? LEVELS[day.level ?? levelOf(day.count)] : "",
                )}
              />
            ))}
          </Fragment>
        ))}
      </div>

      <div
        ref={tooltipRef}
        style={{ left, top: hovered?.top ?? 0 }}
        className={cn(
          "pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+0.25rem)] whitespace-nowrap rounded-lg bg-foreground px-2 py-1 text-xs text-background shadow-lg transition-opacity duration-100",
          hovered ? "opacity-100" : "opacity-0",
        )}
      >
        {hovered
          ? `${hovered.day.count === 0 ? "No" : hovered.day.count} contribution${hovered.day.count === 1 ? "" : "s"} on ${formatter.format(new Date(`${hovered.day.date}T00:00:00Z`))}`
          : ""}
      </div>
    </div>
  );
}

function levelOf(count: number): 0 | 1 | 2 | 3 | 4 {
  return count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 9 ? 3 : 4;
}

function GithubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
      <path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" />
    </svg>
  );
}

export function LinkedinIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.05c.53-.95 1.83-1.95 3.75-1.95 4 0 4.4 2.4 4.4 5.6V21h-4v-5.6c0-1.35-.03-3.1-1.9-3.1-1.9 0-2.2 1.45-2.2 2.99V21h-4V9Z" />
    </svg>
  );
}

export function MediumIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
      <path d="M4.21 0A4.201 4.201 0 0 0 0 4.21v15.58A4.201 4.201 0 0 0 4.21 24h15.58A4.201 4.201 0 0 0 24 19.79v-1.093c-.137.013-.278.02-.422.02-2.577 0-4.027-2.146-4.09-4.832a7.592 7.592 0 0 1 .022-.708c.093-1.186.475-2.241 1.105-3.022a3.885 3.885 0 0 1 1.395-1.1c.468-.237 1.127-.367 1.664-.367h.023c.101 0 .202.004.303.01V4.211A4.201 4.201 0 0 0 19.79 0Zm.198 5.583h4.165l3.588 8.435 3.59-8.435h3.864v.146l-.019.004c-.705.16-1.063.397-1.063 1.254h-.003l.003 10.274c.06.676.424.885 1.063 1.03l.02.004v.145h-4.923v-.145l.019-.005c.639-.144.994-.353 1.054-1.03V7.267l-4.745 11.15h-.261L6.15 7.569v9.445c0 .857.358 1.094 1.063 1.253l.02.004v.147H4.405v-.147l.019-.004c.705-.16 1.065-.397 1.065-1.253V6.987c0-.857-.358-1.094-1.064-1.254l-.018-.004zm19.25 3.668c-1.086.023-1.733 1.323-1.813 3.124H24V9.298a1.378 1.378 0 0 0-.342-.047Zm-1.862 3.632c-.1 1.756.86 3.239 2.204 3.634v-3.634z" />
    </svg>
  );
}

export function XIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

