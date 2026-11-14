import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PullUpWords } from "@/components/ui/pull-up-words";

interface SectionHeaderProps {
  title: ReactNode;
  /** One line under the title. */
  description?: ReactNode;
  /** Small mono line above the title (e.g. a shell command). Decorative ink, not accent. */
  eyebrow?: ReactNode;
  /** A link or control aligned to the right on wide screens (e.g. "Read the case study →"). */
  action?: ReactNode;
  /** id for the heading, for `aria-labelledby` on the section. */
  headingId?: string;
  className?: string;
}

/**
 * The one way a home or page section is introduced: Newsreader title (24 px, 30 px from
 * `sm`), a muted one-line description, optional eyebrow and action. Static and
 * server-renderable; the section around it owns the arrival motion, so the header never
 * animates twice.
 */
export function SectionHeader({ title, description, eyebrow, action, headingId, className }: SectionHeaderProps) {
  return (
    <div
      data-slot="section-header"
      className={cn(action && "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}
    >
      <div>
        {eyebrow ? (
          <p data-animate="fade" className="mb-1 font-mono text-micro tracking-widest text-muted-foreground">
            {eyebrow}
          </p>
        ) : null}
        <h2 id={headingId} className="title text-3xl leading-[1.05] sm:text-[2.5rem]">
          {/* Plain-text titles pull up word by word; anything richer wipes up as one piece */}
          {typeof title === "string" ? <PullUpWords text={title} /> : <span data-animate="mask" className="inline-block">{title}</span>}
        </h2>
        {description ? (
          <p data-animate="fade" className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {action ? (
        <div data-animate="fade" className="shrink-0">
          {action}
        </div>
      ) : null}
    </div>
  );
}
