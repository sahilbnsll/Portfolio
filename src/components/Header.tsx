"use client";

import Link from "next/link";
import { usePagePath } from "@/hooks/usePagePath";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Bot, Download, Menu, X } from "lucide-react";
import Image from "@/components/ui/image";
import ThemeToggle from "@/components/ThemeToggle";
import TerminalToggle from "@/components/TerminalToggle";
import ReaderMeter from "@/components/ReaderMeter";
import SearchButton from "@/components/search/SearchButton";
import RecruiterSwitch from "@/components/recruiter/RecruiterSwitch";
import SoundToggle from "@/components/SoundToggle";
import { CONTACT_LINK, NAV } from "@/components/nav";
import { cn } from "@/lib/utils";

const LINKS = [{ label: "Home", href: "/" }, ...NAV, CONTACT_LINK];

/** An inked capsule: the two trays the bar is made of. */
const tray = "rounded-full border-2 border-frame bg-paper shadow-[3px_3px_0_rgb(var(--shade))]";

/**
 * The site's one navigation bar, the same on every page: who this is on the left, the pages in an
 * inked tray with the current one filled, and the tools in a second tray (mode, readers, search,
 * terminal, assistant) with the light cord hanging beside it. Below 1024px the pages move into a
 * menu, which closes on Escape and on navigation and locks page scroll.
 */
export default function Header() {
  const pathname = usePagePath();
  const reduce = useReducedMotion() ?? false;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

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

  const active = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
  // the contact page opens on its rust band: a solid bar there, or the bare one would sink into it
  const solid = scrolled || open || pathname === "/contact";

  return (
    <header
      data-site-header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b-2 transition-[background-color,border-color] duration-300",
        solid ? cn("border-frame", pathname === "/contact" ? "bg-paper" : "glass-strong") : "border-transparent",
      )}
    >
      <div className="container-page flex h-16 items-center justify-between gap-2 sm:gap-3">
        <Link href="/" aria-label="Sahil Bansal, home" className="group flex min-w-0 items-center gap-2.5">
          <span className="relative size-9 shrink-0">
            <Image
              src="/img/avatar.jpg"
              alt=""
              width={72}
              height={72}
              className="size-9 rounded-full border-2 border-frame object-cover transition-transform duration-200 group-hover:-rotate-6 motion-reduce:transition-none"
            />
            <span aria-hidden className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-paper bg-ok" />
          </span>
          <span className="min-w-0 leading-none max-[359px]:hidden">
            <span className="block whitespace-nowrap text-[0.95rem] font-black tracking-[-0.02em] text-ink transition-colors group-hover:text-accent">
              Sahil <br className="min-[400px]:hidden" />
              Bansal
            </span>
            <span className="mt-1 block whitespace-nowrap text-[0.6rem] font-bold uppercase tracking-[0.14em] text-ink-2 max-md:hidden lg:max-xl:hidden">
              Platform · DevOps · SRE
            </span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className={cn("flex items-center p-1", tray)}>
            {LINKS.map((item) => {
              const on = active(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "relative isolate inline-flex h-8 items-center whitespace-nowrap rounded-full px-3 text-sm font-semibold transition-colors duration-200 xl:px-3.5",
                      on ? "text-paper" : "text-ink-2 hover:bg-panel hover:text-ink",
                    )}
                  >
                    {on && (
                      <motion.span
                        aria-hidden
                        layoutId="nav-now"
                        className="absolute inset-0 -z-10 rounded-full bg-ink"
                        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 480, damping: 36 }}
                      />
                    )}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className={cn("flex h-11 items-center px-1", tray)}>
            <RecruiterSwitch className="max-[359px]:hidden" />
            <span aria-hidden className="mx-1 h-5 w-0.5 bg-frame/25 max-[359px]:hidden" />
            <ReaderMeter className="hidden sm:block" />
            <SearchButton className="hidden sm:grid" />
            <TerminalToggle id="terminal-toggle" />
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("chat:open"))}
              aria-label="Ask the assistant"
              aria-haspopup="dialog"
              title="Ask the assistant"
              className="hidden size-9 place-items-center rounded-full text-ink-2 transition-colors hover:bg-panel hover:text-ink sm:grid"
            >
              <Bot className="size-[18px]" aria-hidden />
            </button>
          </div>
          <ThemeToggle />
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full border-2 border-frame bg-paper text-ink transition-colors hover:bg-panel aria-expanded:bg-ink aria-expanded:text-paper lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X key="x" className="icon-swap size-5" aria-hidden /> : <Menu key="menu" className="size-5" aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <div id="mobile-menu" className="menu-in container-page h-[calc(100dvh-4rem)] overflow-y-auto pb-10 lg:hidden">
          <nav aria-label="Main">
            <ul className="flex flex-col divide-y-2 divide-frame border-y-2 border-frame">
              {LINKS.map((item, i) => (
                <li key={item.href} style={{ "--i": i } as React.CSSProperties}>
                  <Link
                    href={item.href}
                    aria-current={active(item.href) ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className="display group flex items-center justify-between py-4 text-3xl transition-colors hover:text-accent aria-[current=page]:italic aria-[current=page]:text-accent"
                  >
                    {item.label}
                    <span aria-hidden className="text-base text-accent transition-transform group-hover:translate-x-1 group-active:translate-x-2">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div
            className="mt-8"
            onClick={() => setOpen(false)} /* the search window takes over from the menu */
          >
            <SearchButton wide />
          </div>
          <RecruiterSwitch row className="mt-4" />
          <div className="mt-1 flex min-h-11 items-center justify-between font-semibold">
            Sound effects
            <SoundToggle className="-mr-1.5" />
          </div>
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
