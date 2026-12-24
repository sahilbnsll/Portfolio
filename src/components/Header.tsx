"use client";

import Link from "next/link";
import { usePagePath } from "@/hooks/usePagePath";
import { useEffect, useState } from "react";
import { Download, Menu, X } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import TerminalToggle from "@/components/TerminalToggle";
import ReaderMeter from "@/components/ReaderMeter";
import SearchButton from "@/components/search/SearchButton";
import RecruiterSwitch from "@/components/recruiter/RecruiterSwitch";
import SoundToggle from "@/components/SoundToggle";
import { CONTACT_LINK, NAV } from "@/components/nav";
import { cn } from "@/lib/utils";

/**
 * Sticky site header. On the home page the hero carries its own nav bar, so this header stays out of
 * view until the hero has scrolled away. Elsewhere it is always there, gaining a solid background
 * once the page scrolls. The mobile menu closes on Escape, on navigation and locks page scroll.
 */
export default function Header() {
  const pathname = usePagePath();
  const home = pathname === "/";
  // Measured for one page: a page turn to "/" keeps this component, and the last page's
  // "scrolled past the hero" would show the header over the hero's own nav until the effect ran
  // and the header slid away. On a page it was not measured for, the header starts as that page
  // starts: at the top, so on the home page out of view from the very first frame.
  const [view, setView] = useState({ path: pathname, scrolled: false, pastHero: !home });
  const fresh = view.path !== pathname;
  const scrolled = fresh ? false : view.scrolled;
  const pastHero = fresh ? !home : view.pastHero;
  const [open, setOpen] = useState(false);
  // The hero has its own nav from tablet width up; on phones it has none, so the header stays.
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const next = { path: pathname, scrolled: y > 8, pastHero: !home || y > window.innerHeight * 0.85 };
      setView((v) =>
        v.path === next.path && v.scrolled === next.scrolled && v.pastHero === next.pastHero ? v : next,
      );
    };
    onScroll();
    // The router scrolls a new page to the top (or back to where it was) after this effect runs.
    const raf = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [home, pathname]);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const hidden = home && wide && !pastHero && !open;
  // The contact page opens on its rust band, where the bare header's ink and orange would vanish.
  const solid = scrolled || open || pathname === "/contact";

  return (
    <header
      data-site-header
      className={cn(
        "fixed inset-x-0 top-0 z-50",
        // a new page sets the header at once; only scrolling animates it
        !fresh && "transition-[transform,background-color,border-color] duration-300",
        solid
          ? cn(
              "border-b-2 border-frame",
              // the contact page's rust band would tint the glass and swallow the orange logo
              // the header crosses the dark and orange volumes too: the strong glass keeps the logo legible
              pathname === "/contact" ? "bg-paper" : "glass-strong",
            )
          : "border-b-2 border-transparent",
        // CSS decides on first paint too, so a phone never sees the header slide in
        home && !pastHero && !open && "md:-translate-y-full",
      )}
      inert={hidden}
    >
      <nav aria-label="Main" className="container-page flex h-16 items-center justify-between gap-2 sm:gap-6 md:max-lg:gap-2.5">
        <Link href="/" className="whitespace-nowrap font-sans text-lg font-black uppercase tracking-[-0.04em] text-accent transition-colors hover:text-ink max-[359px]:text-base">
          Sahil Bansal
        </Link>
        <ul className="hidden items-center md:flex lg:gap-1">
          {NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active(item.href) ? "page" : undefined}
                className={cn(
                  "relative inline-block whitespace-nowrap px-1.5 py-2 text-sm font-medium transition-colors hover:text-ink lg:px-3.5",
                  // the current page is underlined with an inked bar, like a panel's bottom edge
                  "after:absolute after:inset-x-1.5 lg:after:inset-x-3.5 after:bottom-0.5 after:h-[3px] after:origin-left after:bg-accent after:transition-transform",
                  active(item.href) ? "text-ink after:scale-x-100" : "text-ink-2 after:scale-x-0 hover:after:scale-x-100",
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-0 min-[360px]:gap-1">
          <ReaderMeter className="hidden sm:max-md:block xl:block" />
          <SearchButton className="hidden sm:grid" />
          <SoundToggle />
          <TerminalToggle id="terminal-toggle" />
          <RecruiterSwitch className="hidden md:inline-flex" />
          <ThemeToggle />
          <a
            href="/resume.pdf"
            download="Sahil_Bansal_Resume.pdf"
            className="hidden min-h-10 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-ink-2 transition-colors hover:text-accent lg:inline-flex"
          >
            <Download className="size-4" aria-hidden /> CV
            <span className="sr-only">(PDF, one page)</span>
          </a>
          <Link href={CONTACT_LINK.href} className="btn-primary hidden min-h-10 sm:inline-flex">
            {CONTACT_LINK.label}
          </Link>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-md border-2 border-frame text-ink transition-colors hover:bg-panel aria-expanded:bg-ink aria-expanded:text-paper md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X key="x" className="icon-swap size-5" aria-hidden /> : <Menu key="menu" className="size-5" aria-hidden />}
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="menu-in container-page h-[calc(100dvh-4rem)] overflow-y-auto pb-10 md:hidden">
          <ul className="flex flex-col divide-y-2 divide-frame border-y-2 border-frame">
            {[...NAV, CONTACT_LINK].map((item, i) => (
              <li key={item.href} style={{ "--i": i } as React.CSSProperties}>
                <Link
                  href={item.href}
                  aria-current={active(item.href) ? "page" : undefined}
                  className="display group flex items-center justify-between py-5 text-3xl transition-colors hover:text-accent aria-[current=page]:italic aria-[current=page]:text-accent"
                >
                  {item.label}
                  <span aria-hidden className="text-base text-accent transition-transform group-hover:translate-x-1 group-active:translate-x-2">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <div
            className="mt-8"
            onClick={() => setOpen(false)} /* the search window takes over from the menu */
          >
            <SearchButton wide />
          </div>
          <RecruiterSwitch row className="mt-4" />
          <a
            href="/resume.pdf"
            download="Sahil_Bansal_Resume.pdf"
            className="btn-ghost mt-4 inline-flex min-h-12 w-full justify-center gap-2"
          >
            <Download className="size-4" aria-hidden /> Download CV (PDF)
          </a>
        </div>
      )}
    </header>
  );
}
