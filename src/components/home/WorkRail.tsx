"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Chapter II's place-finder: which case study is in front, how far along the strip you are, and
 * a tick per case study that takes you there. On wide screens the strip pans with the page's
 * scroll, so a tick scrolls the page to the point where that case study is centred; on phones
 * the strip is its own scroller, so a tick scrolls it sideways.
 */
export default function WorkRail({ names }: { names: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);

  const parts = useCallback(() => {
    const section = ref.current?.closest<HTMLElement>(".ch-work");
    if (!section) return null;
    const stage = section.querySelector<HTMLElement>(".ch-work-stage");
    const scroller = section.querySelector<HTMLElement>(".ch-work-scroller");
    const track = section.querySelector<HTMLElement>(".ch-work-track");
    const slides = [...section.querySelectorAll<HTMLElement>(".ch-work-slide")];
    if (!stage || !scroller || !track) return null;
    // pinned (wide, motion allowed): the page's scroll pans the strip
    const pinned = getComputedStyle(stage).position === "sticky";
    return { section, scroller, track, slides, pinned };
  }, []);

  // the case study nearest the middle of the screen is the one in front
  useEffect(() => {
    const p = parts();
    if (!p) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const mid = window.innerWidth / 2;
      let best = -1;
      let dist = Infinity;
      p.slides.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const d = Math.abs(r.left + r.width / 2 - mid);
        if (d < dist && d < r.width * 0.6) {
          dist = d;
          best = i;
        }
      });
      setActive((a) => (a === best ? a : best));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    p.scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      p.scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [parts]);

  const go = (i: number) => {
    const p = parts();
    const slide = p?.slides[i];
    if (!p || !slide) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = smooth ? "smooth" : "auto";
    if (p.pinned) {
      const t = p.track.getBoundingClientRect();
      const s = slide.getBoundingClientRect();
      const overhang = t.width - window.innerWidth;
      const centre = s.left + s.width / 2 - t.left;
      const progress = Math.min(1, Math.max(0, (centre - window.innerWidth / 2) / overhang));
      const top = p.section.getBoundingClientRect().top + window.scrollY;
      const range = p.section.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + progress * range, behavior });
    } else {
      const s = slide.getBoundingClientRect();
      const c = p.scroller.getBoundingClientRect();
      p.scroller.scrollTo({
        left: p.scroller.scrollLeft + s.left - c.left - (c.width - s.width) / 2,
        behavior,
      });
    }
  };

  const n = names.length;
  return (
    <div ref={ref} className="ch-work-rail">
      <p className="ch-work-where" aria-live="polite">
        {active < 0 ? (
          <>
            <b>{String(n).padStart(2, "0")}</b> case studies
          </>
        ) : (
          <>
            <b>
              {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
            </b>{" "}
            <span className="ch-work-where-name">{names[active]}</span>
          </>
        )}
      </p>
      <ol className="ch-work-ticks" style={{ "--at": Math.max(0, active) / Math.max(1, n - 1), "--on": active < 0 ? 0 : 1 } as React.CSSProperties}>
        {names.map((name, i) => (
          <li key={name}>
            <button
              type="button"
              className="ch-work-tick"
              aria-current={i === active ? "true" : undefined}
              aria-label={`Case study ${i + 1}: ${name}`}
              title={name}
              onClick={() => go(i)}
            >
              <span aria-hidden>{String(i + 1).padStart(2, "0")}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
