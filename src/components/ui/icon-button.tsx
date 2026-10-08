import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Icon, type IconName } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/**
 * Icon-only button (Reactive Resume's IconButton). The accessible name is required by the
 * type (`label`), doubles as the native tooltip, and is never optional: an icon alone tells
 * a screen reader nothing. Hit area grows to 44×44 on touch screens (`touch-target`)
 * without changing the visual size.
 */
const iconButtonVariants = cva(
  "touch-target inline-flex shrink-0 items-center justify-center rounded-md text-muted-foreground transition-[background-color,color,transform] duration-quick ease-enter hover:text-foreground active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        ghost: "hover:bg-hover active:bg-press",
        outline: "border border-input bg-card shadow-e1 hover:bg-secondary active:bg-press",
      },
      size: {
        sm: "size-7", // 28 px
        md: "size-8", // 32 px
        lg: "size-9", // 36 px
      },
    },
    defaultVariants: { variant: "ghost", size: "md" },
  },
);

const GLYPH: Record<NonNullable<VariantProps<typeof iconButtonVariants>["size"]>, number> = { sm: 16, md: 18, lg: 20 };

export interface IconButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label">,
    VariantProps<typeof iconButtonVariants> {
  /** Accessible name and tooltip. */
  label: string;
  icon: IconName;
  /** Glyph size override in px (defaults: sm 16, md 18, lg 20). */
  iconSize?: number;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, icon, iconSize, variant, size, className, type = "button", title, ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={title ?? label}
      data-slot="icon-button"
      className={cn(iconButtonVariants({ variant, size }), className)}
      {...props}
    >
      <Icon name={icon} size={iconSize ?? GLYPH[size ?? "md"]} />
    </button>
  ),
);
IconButton.displayName = "IconButton";

export { iconButtonVariants };
