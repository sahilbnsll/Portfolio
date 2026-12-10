import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Pieces of a manga chapter page (see ./MangaChapter). Plain server components: the chapter's
 * scroll engine finds panels by their class and drives them with CSS variables.
 */

/** One panel. Panels are drawn in the order they appear. */
export function Panel({ className, children, tone }: { className?: string; children: ReactNode; tone?: "tone" | "lines" | "ink" }) {
  return (
    <div
      className={cn(
        "manga-cell cp p-5 sm:p-6",
        tone === "tone" && "cp-tone",
        tone === "lines" && "cp-lines",
        tone === "ink" && "cp-ink",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The chapter's title panel: caption, heading and an optional link. */
export function ChapterTitle({
  id,
  chapter,
  label,
  title,
  link,
  className,
}: {
  id: string;
  chapter: string;
  label: string;
  title: ReactNode;
  link?: { href: string; label: string };
  className?: string;
}) {
  return (
    <Panel className={cn("flex flex-col justify-between gap-6 sm:p-8", className)} tone="tone">
      <div>
        <p className="comic-caption mb-5">
          Chapter {chapter} — {label}
        </p>
        <h2 id={id} className="display max-w-3xl text-[clamp(2rem,3.6vw,3.4rem)]">
          {title}
        </h2>
      </div>
      {link &&
        (link.href.startsWith("http") ? (
          <a href={link.href} target="_blank" rel="noopener noreferrer" className="cta-link self-start">
            {link.label} <ArrowUpRight className="size-4" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          <Link href={link.href} className="cta-link self-start">
            {link.label} <ArrowRight className="size-4" aria-hidden />
          </Link>
        ))}
    </Panel>
  );
}

/** A narration box: the narrator's voice, square and boxed. */
export function Narration({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("narration cp-narration", className)}>{children}</p>;
}

/** A speech bubble: someone talking. `right` points the tail the other way. */
export function Bubble({ children, right, className }: { children: ReactNode; right?: boolean; className?: string }) {
  return <p className={cn("speech cp-bubble", right && "speech-right", className)}>{children}</p>;
}

/** A sound effect, lettered over the panel. Decorative. */
export function Sfx({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span aria-hidden className={cn("sfx cp-sfx block", className)}>
      {children}
    </span>
  );
}
