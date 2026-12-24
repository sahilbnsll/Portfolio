"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePagePath } from "@/hooks/usePagePath";
import { addStamp, kindOf, readStamps } from "@/lib/stamps";

/** A page counts as read when its end was on screen after this long, and as used after three clicks or entries. */
const READ_MS = 12_000;
const USES = 3;

/** Stamps case studies, essays and tools once a visitor has finished them, and says so in a corner. */
export default function StampHost() {
  const path = usePagePath();
  const [won, setWon] = useState<number | null>(null);

  useEffect(() => {
    setWon(null);
    const kind = kindOf(path);
    if (!kind || readStamps()[path]) return;
    let hide: ReturnType<typeof setTimeout>;
    const award = () => {
      if (!addStamp(path)) return;
      setWon(Object.keys(readStamps()).length);
      hide = setTimeout(() => setWon(null), 7000);
    };
    if (kind === "use") {
      let n = 0;
      const main = document.getElementById("main");
      const used = (e: Event) => {
        if (!(e.target as Element | null)?.closest?.("button,input,select,textarea,summary")) return;
        if (++n < USES) return;
        stop();
        award();
      };
      const stop = () => ["click", "change"].forEach((t) => main?.removeEventListener(t, used));
      ["click", "change"].forEach((t) => main?.addEventListener(t, used));
      return () => {
        stop();
        clearTimeout(hide);
      };
    }
    const from = Date.now();
    let wait: ReturnType<typeof setTimeout>;
    const end = document.querySelector("#article-body + footer") ?? document.querySelector("body footer");
    if (!end) return;
    const io = new IntersectionObserver((all) => {
      clearTimeout(wait);
      if (!all[all.length - 1].isIntersecting) return;
      wait = setTimeout(
        () => {
          io.disconnect();
          award();
        },
        Math.max(600, READ_MS - (Date.now() - from)),
      );
    });
    io.observe(end);
    return () => {
      io.disconnect();
      clearTimeout(wait);
      clearTimeout(hide);
    };
  }, [path]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-4 sm:bottom-6">
      {won !== null && (
        <Link
          href="/stamps"
          className="oncall-stamp pointer-events-auto flex min-h-12 -rotate-2 items-center gap-3 border-[3px] border-accent bg-paper px-4 py-2 font-semibold shadow-[4px_4px_0_rgb(var(--shade))]"
        >
          <span className="display text-xl italic text-accent">Stamped!</span>
          <span className="underline underline-offset-4">{won === 1 ? "Your first" : `That's ${won}`}. See your card</span>
        </Link>
      )}
    </div>
  );
}
