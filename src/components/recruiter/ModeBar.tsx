"use client";

import { useEffect, useRef, useState } from "react";
import { BriefcaseBusiness, Download } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Stays under the header for the whole page, says which mode this is, and follows the reader: the
 * orange bar slides to the section on screen. Each tab still jumps to its section.
 */
export default function ModeBar({ sections }: { sections: readonly (readonly [string, string])[] }) {
  const [at, setAt] = useState(sections[0][0]);
  const list = useRef<HTMLUListElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  // the current section is the last one whose top has passed the upper third; at the very end, the last
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = window.innerHeight * 0.35;
      const end =
        window.scrollY + window.innerHeight >= (document.querySelector("main")?.getBoundingClientRect().bottom ?? Infinity) + window.scrollY - 4;
      let now = sections[0][0];
      for (const [id] of sections) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) now = id;
      }
      setAt(end ? sections[sections.length - 1][0] : now);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [sections]);

  // slide the orange bar to the current tab; on phones, bring that tab into view without moving the page
  useEffect(() => {
    const place = () => {
      const ul = list.current;
      const a = ul?.querySelector<HTMLElement>('[aria-current="true"]')?.parentElement;
      if (!ul || !a || !bar.current) return;
      bar.current.style.transform = `translateX(${a.offsetLeft + 10}px) scaleX(${(a.clientWidth - 20) / 100})`;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      ul.scrollTo({ left: a.offsetLeft - ul.clientWidth / 2 + a.clientWidth / 2, behavior: still ? "instant" : "smooth" });
    };
    place();
    window.addEventListener("resize", place);
    void document.fonts?.ready.then(place);
    return () => window.removeEventListener("resize", place);
  }, [at]);

  return (
    <nav aria-label="Recruiter mode" className="sticky top-16 z-30 border-b-2 border-frame bg-paper">
      <div className="container-page flex h-12 items-center gap-4">
        <p className="flex h-full shrink-0 items-center gap-2 bg-accent px-3 text-sm font-bold text-accent-ink">
          <BriefcaseBusiness aria-hidden className="size-4" />
          <span className="max-sm:sr-only">Recruiter mode</span>
        </p>
        <ul ref={list} className="relative flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
          {sections.map(([id, name]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={at === id ? "true" : undefined}
                className={cn(
                  "inline-flex h-12 items-center whitespace-nowrap px-2.5 text-sm font-semibold transition-colors duration-200",
                  at === id ? "text-ink" : "text-ink-2 hover:text-ink",
                )}
              >
                {name}
              </a>
            </li>
          ))}
          <li aria-hidden role="presentation" className="pointer-events-none absolute bottom-0 left-0">
            <span
              ref={bar}
              className="block h-[3px] w-[100px] origin-left scale-x-0 bg-accent transition-transform duration-300 ease-out motion-reduce:transition-none"
            />
          </li>
        </ul>
        <a
          href="/resume.pdf"
          download="Sahil_Bansal_Resume.pdf"
          className="inline-flex h-11 shrink-0 items-center gap-1.5 text-sm font-bold hover:text-accent"
        >
          <Download aria-hidden className="size-4" /> CV
        </a>
      </div>
    </nav>
  );
}
