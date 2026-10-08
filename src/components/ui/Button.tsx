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
  "touch-target group/button relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[background-color,border-color,color,box-shadow,filter,transform] duration-quick ease-enter active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary font-semibold text-primary-foreground shadow-e1 hover:brightness-[0.94] dark:hover:brightness-110",
        destructive:
          "bg-destructive text-destructive-foreground shadow-e1 hover:brightness-[0.92]",
        outline:
          "border border-input bg-card text-foreground shadow-e1 hover:bg-secondary active:bg-press",
        secondary:
          "border border-input bg-card text-foreground hover:bg-secondary active:bg-press",
        ghost: "text-foreground hover:bg-hover active:bg-press",
        link: "text-accent-text underline-offset-4 hover:underline active:scale-100",
        black_white: "bg-foreground font-semibold text-background shadow-e1 hover:opacity-90",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-11 rounded-lg px-5 text-base",
        icon: "h-9 w-9",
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
