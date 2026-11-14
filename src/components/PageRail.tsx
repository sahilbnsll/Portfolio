"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CHAPTERS } from "@/components/home/Story";

/**
 * A slim guide on wide screens, on every page: one dot per part of the page, the current one named.
 * The home page uses its story chapters; any other page uses its own `<h2>` headings, found in the
 * DOM, so a new page or section gets a rail without any wiring. It rescans when the route or the
 * content changes (lists load in, articles render), and stays hidden on pages with fewer than two parts.
 */

type Item = { id: string; label: string };

const MAX = 10;

function scan(home: boolean): Item[] {
  if (home) {
    return Array.from(document.querySelectorAll<HTMLElement>("[data-chapter]")).map((el) => ({
      id: el.id,
      label: CHAPTERS[Number(el.dataset.chapter) - 1]?.label ?? el.id,
    }));
  }
  const out: Item[] = [];
  document.querySelectorAll<HTMLElement>("main h2").forEach((el, i) => {
    if (out.length >= MAX || el.closest("[aria-hidden='true'], [hidden], dialog")) return;
    const label = (el.textContent ?? "").trim().replace(/\s+/g, " ");
    if (!label || !el.getClientRects().length || parseFloat(getComputedStyle(el).fontSize) < 20) return; // card titles are not parts of the page
    if (!el.id) el.id = `part-${i + 1}`;
    out.push({ id: el.id, label: label.length > 26 ? `${label.slice(0, 25)}…` : label });
  });
  return out;
}

const same = (a: Item[], b: Item[]) => a.length === b.length && a.every((x, i) => x.id === b[i].id && x.label === b[i].label);

function pageName(path: string) {
  const seg = path.split("/").filter(Boolean)[0];
  return seg ? seg : "home";
}

export default function PageRail() {
  const pathname = usePathname();
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState(1);
  const [idle, setIdle] = useState(false);
  const [progress, setProgress] = useState(0); // how far down the page, 0 to 100

  useEffect(() => {
    let frame = 0;
    let found: Item[] = [];
    const home = pathname === "/";
    const measure = () => {
      frame = 0;
      const next = scan(home);
      if (!same(found, next)) {
        found = next;
        setItems(next);
      }
      const vh = window.innerHeight;
      let a = 0;
      next.forEach((it, i) => {
        const el = document.getElementById(it.id);
        if (el && el.getBoundingClientRect().top < vh * (home ? 0.5 : 0.4)) a = i + 1;
      });
      a = Math.max(a, 1); // something is always marked: the first part until you scroll past it
      setActive((prev) => (prev === a ? prev : a));
      const room = document.documentElement.scrollHeight - vh;
      const pct = room > 0 ? Math.round(Math.min(1, Math.max(0, window.scrollY / room)) * 100) : 0;
      setProgress((prev) => (prev === pct ? prev : pct));
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    setItems([]);
    setActive(1);
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    // Folds down to quiet dots after a few seconds of stillness; any scroll, pointer move or focus wakes it.
    let timer = 0;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), 3500);
    };
    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("keydown", wake);
    const main = document.getElementById("main-content");
    const mo = new MutationObserver(queue);
    if (main) mo.observe(main, { childList: true, subtree: true });
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("keydown", wake);
      window.clearTimeout(timer);
      mo.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);

  if (items.length < 2) return null;
  // In a portal on <body>: the page wrapper carries a transform while the laptop intro and outro play,
  // and that would turn this fixed rail into one that scrolls away with the page.
  return createPortal(
    <nav
      aria-label={pathname === "/" ? "Story chapters" : "On this page"}
      data-visible="true"
      data-idle={idle}
      onFocus={() => setIdle(false)}
      className="story-rail fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      <span className="story-rail-page mb-1 flex items-center gap-2 font-mono text-micro uppercase tracking-widest text-primary">
        {pageName(pathname)}
        <span className="tabular-nums text-muted-foreground">{String(progress).padStart(3, "0")}%</span>
      </span>
      {items.map((it, i) => (
        <a
          key={it.id}
          href={`#${it.id}`}
          aria-current={active === i + 1 ? "true" : undefined}
          className="group flex items-center gap-2 font-mono text-micro text-muted-foreground transition-colors hover:text-foreground aria-[current=true]:text-foreground"
        >
          <span className="translate-x-1 opacity-0 transition-[opacity,transform] duration-standard ease-enter group-hover:translate-x-0 group-hover:opacity-100 group-aria-[current=true]:translate-x-0 group-aria-[current=true]:opacity-100">
            {it.label}
          </span>
          <span className="block h-1.5 w-1.5 rounded-full bg-border transition-[background-color,transform] duration-standard group-hover:bg-foreground group-aria-[current=true]:scale-150 group-aria-[current=true]:bg-primary" />
        </a>
      ))}
    </nav>,
    document.body,
  );
}
