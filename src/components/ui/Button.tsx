import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Enterprise button model adapted from Reactive Resume (MIT):
 * - Mobile touch-target utility ensuring >= 44x44px minimum hit area without visual growth.
 * - Quick color/transform transitions on the shared ease (`duration-quick ease-enter`).
 * - Micro press feedback (`active:scale-[0.98]`).
 * - Accessible disabled and loading states (`aria-busy`).
 * - Safe Radix Slot / asChild delegation.
 */
const buttonVariants = cva(
  "touch-target group/button relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium tracking-[-0.01em] transition-[background-color,border-color,color,box-shadow,filter,transform] duration-quick ease-enter active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary font-semibold text-primary-foreground shadow-[0_1px_0_0_hsl(0_0%_100%/0.18)_inset,0_10px_28px_-12px_hsl(var(--primary)/0.85)] hover:-translate-y-px hover:brightness-[0.95] hover:shadow-[0_1px_0_0_hsl(0_0%_100%/0.18)_inset,0_14px_32px_-12px_hsl(var(--primary)/0.95)] dark:hover:brightness-110",
        destructive:
          "bg-destructive text-destructive-foreground shadow-e1 hover:brightness-[0.92]",
        outline:
          "border border-border bg-background/70 text-foreground shadow-e1 backdrop-blur-sm hover:-translate-y-px hover:border-foreground/25 hover:bg-card active:bg-press",
        secondary:
          "border border-border bg-card text-foreground hover:border-foreground/25 hover:bg-secondary active:bg-press",
        ghost: "text-foreground hover:bg-hover active:bg-press",
        link: "text-accent-text underline-offset-4 hover:underline active:scale-100",
        black_white: "bg-foreground font-semibold text-background shadow-e1 hover:opacity-90",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8 px-3.5 text-xs",
        lg: "h-12 px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    if (asChild) {
      return (
        <Slot data-slot="button"
          className={cn(buttonVariants({ variant, size, className }))}
          ref={ref as any}
          {...(props as any)}
        >
          {children}
        </Slot>
      );
    }

    return (
      <button data-slot="button"
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading ? "true" : undefined}
        {...props}
      >
        {loading && (
          <span
            className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden="true"
          />
        )}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
