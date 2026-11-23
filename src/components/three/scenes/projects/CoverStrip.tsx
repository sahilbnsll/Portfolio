"use client";

import * as React from "react";
import Image from "@/components/ui/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The carousel without WebGL: a strip of covers that scrolls sideways, the front one ringed.
 * The links are left out of the tab order; the caption under it is the keyboard way in.
 */
export default function CoverStrip({
  slides,
  front,
  follow,
}: {
  slides: { name: string; image: string; href: string }[];
  front: number;
  /** Scroll the front cover into view (after the visitor stepped, not on first paint). */
  follow: boolean;
}) {
  const strip = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = strip.current;
    const item = el?.children[front] as HTMLElement | undefined;
    if (!el || !item || !follow) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({
      left: item.offsetLeft - (el.clientWidth - item.clientWidth) / 2,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [front, follow]);

  return (
    <div className="flex h-full items-center">
      <div
        ref={strip}
        className="flex w-full snap-x snap-mandatory gap-4 overflow-x-hidden px-[calc(50%-35vw)] py-4 [scrollbar-width:none] sm:px-[calc(50%-11rem)] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((s, i) => (
          <Link
            key={s.href}
            href={s.href}
            tabIndex={-1}
            aria-hidden="true"
            className={cn(
              "relative aspect-video w-[70vw] shrink-0 snap-center overflow-hidden rounded-xl border border-border bg-secondary shadow-e1 transition-[opacity,box-shadow] duration-standard sm:w-[22rem]",
              i === front ? "opacity-100 shadow-e3 ring-2 ring-primary/50" : "opacity-60",
            )}
          >
            <Image src={s.image} alt="" fill sizes="(max-width: 640px) 70vw, 352px" className="object-cover object-top" />
          </Link>
        ))}
      </div>
    </div>
  );
}
