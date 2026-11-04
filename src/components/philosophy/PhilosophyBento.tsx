"use client";

import { PRINCIPLES, type Principle } from "@/data/philosophy";
import { VISUALS } from "@/components/philosophy/visuals";
import { PlayCard } from "@/components/ui/play-card";

/**
 * "engineering philosophy": four principles as a bento grid, adapted from a bento-grid reference
 * whose cards each play a small looping animation. Differences for this site:
 *
 * - The pictures are the principles themselves, played as short stories (a pod being replaced while
 *   its state stays put, a node failing while traffic reroutes, monitoring giving way to a trace, a
 *   plan typed out and applied). They use theme tokens only and animate transform and opacity.
 * - They do not loop forever: a card plays once when it scrolls into view and again when the pointer
 *   enters it (`PlayCard`), then rests on the finished picture. Under reduced motion they never play.
 *   Nothing moves without a reason, which keeps clear of WCAG 2.2.2.
 * - The cards are not links or buttons; the text is the content and the picture is decoration.
 *
 * The layout is offset on large screens (wide, narrow, then narrow, wide) so the grid reads as a bento
 * and not four equal tiles.
 */

const LAYOUT: Record<Principle["id"], string> = {
  stateless: "sm:col-span-2 lg:col-span-4",
  failure: "lg:col-span-2",
  observability: "lg:col-span-2",
  iac: "sm:col-span-2 lg:col-span-4",
};

export default function PhilosophyBento() {
  return (
    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
      {PRINCIPLES.map((p) => {
        const Visual = VISUALS[p.id];
        return (
          <PlayCard key={p.id} data-slot="philosophy-card" data-animate="scale" data-spotlight data-tilt="4" data-principle={p.id} className={LAYOUT[p.id]} panel={<Visual />}>
            <h3 className="text-heading font-semibold leading-tight text-foreground">{p.title}</h3>
            <p className="mt-1.5 text-small leading-relaxed text-muted-foreground">{p.body}</p>
          </PlayCard>
        );
      })}
    </div>
  );
}
