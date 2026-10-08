import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Enterprise badge / pill system adapted from Reactive Resume (MIT).
 * Uses semantic status colors (`neutral`, `accent`, `solid`, `warn`, `danger`, `info`, `outline`).
 * Preserves backwards compatibility for `default`, `secondary`, `destructive`.
 */
const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border px-2 text-xs font-medium whitespace-nowrap transition-colors select-none [&>[data-slot=icon]]:!text-[14px] [&>svg]:pointer-events-none [&>svg]:!size-3",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground shadow-sm hover:brightness-95",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground shadow-sm hover:brightness-95",
        outline:
          "border-border/80 bg-transparent text-muted-foreground",
        neutral:
          "border-transparent bg-secondary text-muted-foreground",
        accent:
          "border-transparent bg-accent-soft text-accent-text",
        solid:
          "border-transparent bg-primary text-primary-foreground font-semibold",
        warn:
          "border-transparent bg-warn-soft text-warn-text",
        danger:
          "border-transparent bg-danger-soft text-danger-text",
        info:
          "border-transparent bg-info-soft text-info-text",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
