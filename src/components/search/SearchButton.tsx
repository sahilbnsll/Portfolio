"use client";

import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

/** Opens site search. The window itself is SearchHost's; it also answers Ctrl+K and "/". */
export default function SearchButton({ className, wide }: { className?: string; wide?: boolean }) {
  const open = () => window.dispatchEvent(new Event("search:open"));
  const warm = () => window.dispatchEvent(new Event("search:warm"));
  if (wide)
    return (
      <button type="button" onClick={open} onPointerDown={warm} className={cn("btn-ghost min-h-12 w-full", className)}>
        <Search aria-hidden className="size-4" /> Search the site
      </button>
    );
  return (
    <button
      type="button"
      onClick={open}
      onPointerEnter={warm}
      onFocus={warm}
      aria-label="Search the site"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K"
      title="Search (Ctrl+K)"
      className={cn("size-9 place-items-center rounded-full text-ink-2 transition-colors hover:bg-panel hover:text-ink", className ?? "grid")}
    >
      <Search className="size-[18px]" aria-hidden />
    </button>
  );
}
