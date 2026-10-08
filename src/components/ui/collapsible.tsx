import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/**
 * Height-animated panel (Reactive Resume's collapsible): grid rows go 0fr ↔ 1fr, so no
 * measuring. Opens over D2, closes over D2 × 0.7 (`duration-exit`). `visibility` is part of
 * the transition, so a closed panel stays visible only until its close animation ends and is
 * then out of the tab order and the accessibility tree (no `aria-hidden` focus traps).
 *
 * The trigger is the caller's button, wired with `aria-expanded={open}` and
 * `aria-controls={id}`; `CollapsibleChevron` is the matching indicator.
 */
export function CollapsiblePanel({
  open,
  id,
  className,
  children,
}: {
  open: boolean;
  id: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      data-slot="collapsible-panel"
      data-state={open ? "open" : "closed"}
      className={cn(
        "grid transition-[grid-template-rows,opacity,visibility] ease-enter",
        open ? "visible grid-rows-[1fr] opacity-100 duration-standard" : "invisible grid-rows-[0fr] opacity-0 duration-exit",
        className,
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** Chevron that turns to point up while its panel is open. */
export function CollapsibleChevron({ open, size = 18 }: { open: boolean; size?: number }) {
  return (
    <Icon
      name="expand_more"
      size={size}
      className={cn("transition-transform duration-standard ease-enter", open && "rotate-180")}
    />
  );
}
