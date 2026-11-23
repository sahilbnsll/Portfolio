import type { CSSProperties } from "react";
import Image from "@/components/ui/image";
import { cn } from "@/lib/utils";
import { getToolIcon } from "@/lib/tool-icons";
import { initials } from "@/lib/logo-grid";

/**
 * A skill's mark on a white plate: its logo when the tool has one, otherwise its initials in a darkened
 * shade of the area's colour (the plain colour is too light on white to read: 2.5:1 for the green). Decorative (`aria-hidden`): the skill's name is always next to it in text.
 */
export function SkillTile({
  name,
  color,
  size = "md",
  className,
  style,
}: {
  name: string;
  color: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  style?: CSSProperties;
}) {
  const icon = getToolIcon(name);
  // The logo is drawn with `fill` inside a plate of fixed size, so `object-contain` always applies: a tall
  // mark (MongoDB is 256 x 549) shrinks to fit instead of growing past the plate.
  const box = size === "lg" ? "size-14 rounded-xl" : size === "md" ? "size-12 rounded-xl" : "size-10 rounded-lg";
  const pad = size === "sm" ? "p-2" : "p-2.5";
  return (
    <span
      aria-hidden="true"
      className={cn("relative shrink-0 overflow-hidden bg-white shadow-e1 ring-1 ring-border/60", box, className)}
      style={style}
    >
      {icon ? (
        <Image src={icon.url} alt="" fill sizes="56px" className={cn("object-contain", pad)} />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-caption font-bold tracking-tight" style={{ color: `color-mix(in srgb, ${color} 55%, black)` }}>
          {initials(name)}
        </span>
      )}
    </span>
  );
}
