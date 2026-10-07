import { cn } from "@/lib/utils";
import { coverIcons, topicOf, type CoverIcon, type Post } from "@/lib/blog";

/**
 * Generated cover art: the post's tools as tiles on a dotted field, washed in the
 * topic's colour. Same visual language as the skill explorer, so every post has an
 * on-brand image without stock photos. Purely decorative (aria-hidden).
 */

// Lead tile in the middle, supporting tiles low-left and high-right.
const SLOTS = [
  { x: 50, y: 50 },
  { x: 24, y: 66 },
  { x: 76, y: 34 },
] as const;

function Tile({ icon, lead, color }: { icon: CoverIcon; lead: boolean; color: string }) {
  const glyph = icon.kind === "glyph";
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-[28%] border transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]",
        lead
          ? "size-[clamp(2.9rem,19cqw,6rem)] group-hover:-translate-y-1.5 group-hover:scale-[1.04]"
          : "size-[clamp(2rem,12cqw,4rem)] group-hover:translate-y-0.5",
        glyph ? "border-white/25" : "border-black/[0.06] bg-white dark:border-white/10 dark:bg-[#ededf0]",
      )}
      style={{
        ...(glyph ? { background: `linear-gradient(145deg, ${color}, ${color}d9)` } : null),
        boxShadow: lead
          ? `0 0 0 1px ${color}33, 0 22px 44px -20px ${color}b3, inset 0 1px 0 rgba(255,255,255,0.35)`
          : "0 1px 2px rgba(0,0,0,0.06), 0 12px 24px -16px rgba(0,0,0,0.4)",
      }}
    >
      {glyph ? (
        <icon.Icon className="size-[48%] text-white drop-shadow-sm" strokeWidth={2} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={icon.src} alt="" width={48} height={48} decoding="async" className="size-[52%] object-contain" />
      )}
    </span>
  );
}

export default function PostCover({
  post,
  className,
}: {
  post: Pick<Post, "cover" | "topic">;
  className?: string;
}) {
  const icons = coverIcons(post).slice(0, 3);
  const { color } = topicOf(post);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative isolate overflow-hidden rounded-[1.25rem] bg-muted/50 ring-1 ring-inset ring-border/70 [container-type:inline-size] dark:bg-muted/25",
        className,
      )}
    >
      {/* Topic wash: a soft tint plus a glow behind the lead tile that brightens on hover */}
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(150deg, ${color}1f 0%, transparent 55%, ${color}0d 100%)` }}
      />
      <div
        className="absolute inset-0 opacity-70 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: `radial-gradient(42% 62% at 50% 52%, ${color}40, transparent 72%)` }}
      />
      {/* Dot field, faded at the edges */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(circle, hsl(var(--foreground) / 0.14) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
          WebkitMaskImage: "radial-gradient(ellipse at center, #000 20%, transparent 74%)",
          maskImage: "radial-gradient(ellipse at center, #000 20%, transparent 74%)",
        }}
      />
      {/* Connectors from the lead tile */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {icons.slice(1).map((icon, i) => (
          <line
            key={icon.key}
            x1={50}
            y1={50}
            x2={SLOTS[i + 1].x}
            y2={SLOTS[i + 1].y}
            className="stroke-foreground/20"
            strokeWidth={1}
            strokeDasharray="2 4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {icons.map((icon, i) => (
        <span
          key={icon.key}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${SLOTS[i].x}%`, top: `${SLOTS[i].y}%`, zIndex: i === 0 ? 2 : 1 }}
        >
          <Tile icon={icon} lead={i === 0} color={color} />
        </span>
      ))}
    </div>
  );
}
