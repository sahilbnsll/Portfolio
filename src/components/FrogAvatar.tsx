import { cn } from "@/lib/utils";

/**
 * The chat frog as a flat drawing (the 3D mascot's own fallback art), for the small spots: beside
 * each reply and the typing dots. Many of these can sit on screen at once at no cost, where a live
 * 3D frog each would need its own WebGL context.
 */
export default function FrogAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex shrink-0 items-center justify-center rounded-full border border-primary/25 bg-accent-soft", className)}
    >
      <svg viewBox="0 0 200 200" className="size-[78%]">
        <path
          d="M100 170 C58 170 24 160 24 126 C24 104 33 92 44 85 C38 63 50 40 70 40 C86 40 95 50 100 57 C105 50 114 40 130 40 C150 40 162 63 156 85 C167 92 176 104 176 126 C176 160 142 170 100 170 Z"
          fill="#a9d64a"
          stroke="#5f9a24"
          strokeWidth="6"
        />
        <ellipse cx="70" cy="70" rx="8" ry="14" fill="#0a0c09" />
        <ellipse cx="130" cy="70" rx="8" ry="14" fill="#0a0c09" />
        <path d="M84 124 Q100 136 116 124" stroke="#2f5a12" strokeWidth="6" fill="none" strokeLinecap="round" />
      </svg>
    </span>
  );
}
