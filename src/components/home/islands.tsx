"use client";

// Small client islands for the server-rendered home page (src/components/home/HomePage.tsx).
// Each holds only the state or motion it needs; everything around them is server HTML that
// never hydrates.

import { useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { m } from "framer-motion";
import AnimatedNumber from "@/components/AnimatedNumber";
import LazyMount from "@/components/LazyMount";
import { useViewMode } from "@/contexts/ViewModeContext";
import { ARRIVE, ARRIVED, ARRIVE_TRANSITION } from "@/lib/motion";

/** A home section that arrives once as it scrolls in (the shared ARRIVE recipe). */
export function Reveal({
  as = "section",
  id,
  className,
  children,
}: {
  as?: "section" | "div";
  id: string;
  className?: string;
  children: ReactNode;
}) {
  const Tag = as === "div" ? m.div : m.section;
  return (
    <Tag
      id={id}
      className={className}
      initial={ARRIVE}
      whileInView={ARRIVED}
      viewport={{ once: true, margin: "-80px" }}
      transition={ARRIVE_TRANSITION}
    >
      {children}
    </Tag>
  );
}

const InteractiveResume = dynamic(() => import("@/components/InteractiveResume"), { ssr: false });

/**
 * Portfolio view (server-rendered `children`) or the recruiter view (interactive resume,
 * a separate chunk). The server always renders the portfolio view; a saved recruiter
 * preference switches after mount, as before.
 */
export function ViewSwitch({ children }: { children: ReactNode }) {
  const { isRecruiter } = useViewMode();
  if (!isRecruiter) return <>{children}</>;
  return (
    <div className="pb-16 pt-8">
      <header className="mb-8">
        <div className="mb-2 font-mono text-micro tracking-widest text-muted-foreground">
          $ cat ~/resume.yaml | grep -i &quot;impact&quot;
        </div>
        <h1 className="font-serif text-2xl font-bold sm:text-3xl">Interactive Resume</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Click a technology to highlight matching experience.
        </p>
      </header>
      <InteractiveResume />
    </div>
  );
}

/** Opening the page on /#section (or changing the hash) scrolls there smoothly. */
export function HashScroll() {
  useEffect(() => {
    const scrollToHash = () => {
      const id = window.location.hash.replace("#", "");
      if (id) document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const timer = setTimeout(scrollToHash, 300);
    window.addEventListener("hashchange", scrollToHash);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, []);
  return null;
}

const BIRTH = { year: 2002, month: 7, day: 24 }; // 24 Aug 2002 (month is 0-based)

/** Current age, computed in the visitor's browser so a static build never shows a stale number. */
export function HeroAge() {
  const [age, setAge] = useState<number | null>(null);
  useEffect(() => {
    const t = new Date();
    const hadBirthday = t.getMonth() > BIRTH.month || (t.getMonth() === BIRTH.month && t.getDate() >= BIRTH.day);
    setAge(t.getFullYear() - BIRTH.year - (hadBirthday ? 0 : 1));
  }, []);
  return age === null ? null : <AnimatedNumber target={age} />;
}

const WAVE = [0, 14, -8, 14, -4, 10, 0];

/** The hero's waving hand: waves once on load and again on hover. */
export function Wave() {
  return (
    <m.span
      className="ml-2 inline-block origin-[70%_70%] cursor-pointer"
      initial={{ rotate: 0 }}
      animate={{ rotate: [...WAVE, 0] }}
      transition={{ duration: 2, ease: "easeInOut", times: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1], delay: 0.5 }}
      whileHover={{ rotate: WAVE, transition: { duration: 2, ease: "easeInOut", times: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1] } }}
    >
      👋
    </m.span>
  );
}

// The terminal (with the blog index and skill graph it searches) loads as it nears the
// viewport; the slot keeps its measured height until then.
const TERMINAL_SLOT = "h-[357px] sm:h-[326px]";
const InteractiveTerminal = dynamic(() => import("@/components/InteractiveTerminal"), {
  ssr: false,
  loading: () => <div aria-hidden="true" className={TERMINAL_SLOT} />,
});

export function TerminalIsland() {
  return (
    <LazyMount placeholderClassName={TERMINAL_SLOT}>
      <InteractiveTerminal className="min-h-[240px] sm:min-h-[320px]" />
    </LazyMount>
  );
}
