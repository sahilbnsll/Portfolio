import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/**
 * What a section shows when it has nothing to show: no search results, data that failed to
 * load. Reactive Resume's empty state: a 22 px Newsreader headline, a 14 px line saying what
 * happened or what to try, and at most one action. Never a blank gap or silent zeros.
 */
export function EmptyState({
  title,
  children,
  icon,
  action,
  className,
}: {
  title: ReactNode;
  /** One or two sentences: what happened, or what to try. */
  children?: ReactNode;
  icon?: IconName;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-slot="empty-state"
      className={cn("flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border p-6 sm:p-8", className)}
    >
      {icon ? (
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-secondary text-muted-foreground">
          <Icon name={icon} size={20} />
        </span>
      ) : null}
      <p className="font-serif text-sheet-title text-foreground">{title}</p>
      {children ? <div className="max-w-[55ch] text-ui text-muted-foreground">{children}</div> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
