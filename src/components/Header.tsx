"use client";

import Link from "next/link";
import Image from "@/components/ui/image";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { m, AnimatePresence } from "framer-motion";
import { Icon } from "@/components/ui/icon";
import ChatToggle from "./ChatToggle";
import TerminalToggle from "./TerminalToggle";
import ThemeToggle from "./ThemeToggle";
import VisitStats from "./VisitStats";
import ViewModeToggle from "./ViewModeToggle";

import routesData from "@/data/routes.json";
import { TAB_SPRING } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { introLength } from "@/lib/intro";
import { cn } from "@/lib/utils";

type NavLink = {
  name: string;
  href: string;
  title: string;
};

const navLinks: NavLink[] = routesData.routes
  .filter((route) => route.showInNav)
  .map((route) => ({
    name: route.name,
    href: route.path,
    title: route.description,
  }));

function activeHash(): string {
  if (typeof window === "undefined") return "";
  return window.location.hash || "";
}

function isNavActive(pathname: string, hash: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/" && hash === "";
  }
  if (href.startsWith("/#")) {
    return pathname === "/" && hash === href.slice(1);
  }
  return pathname === href || pathname.startsWith(href + "/");
}

/** State not by colour alone: routes are the current "page", home sections the current "location". */
function currentFor(href: string, active: boolean): "page" | "location" | undefined {
  if (!active) return undefined;
  return href.startsWith("/#") ? "location" : "page";
}

/** Local time in Gurugram, for the readouts (minute precision, refreshed every 20 s). */
function useIstClock() {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
    const tick = () => setNow(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 20_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/**
 * The control-room top bar: the brand on the left (monogram, name, live status), the routes as a
 * segmented pill with a sliding indicator, and the tools on the right. On phones the routes open as
 * a full-screen sheet of oversized links. Slides away while scrolling down and returns on the way up.
 */
export default function Header() {
  const pathname = usePathname();
  const currentPathname = pathname ?? "";
  const prefersReducedMotion = usePrefersReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hash, setHash] = useState("");
  const showViewToggle = currentPathname === "/" || currentPathname === "/resume";
  const clock = useIstClock();

  useEffect(() => {
    setHash(activeHash());
    const onHash = () => setHash(activeHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    setHash(activeHash());
    setMobileMenuOpen(false);
  }, [pathname]);

  // The open sheet holds the page still and closes on Escape.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileMenuOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileMenuOpen]);

  // Slide away while scrolling down past the top, come back the moment you scroll up.
  const [hidden, setHidden] = useState(false);
  // Once the page has scrolled, the bar floats: deeper glass and a soft shadow.
  const [lifted, setLifted] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        setLifted(y > introLength() + 12);
        if (Math.abs(y - last) > 4) {
          // On the home page the MacBook intro uses the first stretch of scroll; count from after it.
          setHidden(y > introLength() + 64 && y > last);
          last = y;
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  const isHidden = hidden && !mobileMenuOpen;

  return (
    <header
      data-hidden={isHidden}
      data-lifted={lifted}
      className={cn(
        "sticky top-0 z-50 border-b border-transparent bg-background/70 backdrop-blur-xl [transition:transform_250ms_var(--ease-out-strong),box-shadow_350ms_ease,background-color_350ms_ease,border-color_350ms_ease] data-[hidden=true]:-translate-y-full data-[lifted=true]:border-border/60 data-[lifted=true]:bg-background/75 data-[lifted=true]:shadow-[0_14px_34px_-24px_rgba(0,0,0,0.45)]",
        !prefersReducedMotion && "animate-slide-down-fade-in",
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 md:px-8">
        {/* Brand */}
        <Link href="/" className="group flex min-w-0 items-center gap-2.5 rounded-full pr-2" aria-label="Sahil Bansal, home">
          <span className="relative size-9 shrink-0 rounded-full shadow-e1 ring-1 ring-border transition-transform duration-quick group-hover:scale-105">
            <Image
              src="/img/sahil1.jpeg"
              alt=""
              width={72}
              height={72}
              priority
              className="size-9 rounded-full object-cover"
            />
            <span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 flex size-2.5">
              <span className="absolute inline-flex size-full rounded-full bg-primary opacity-70 motion-safe:animate-ping" />
              <span className="relative inline-flex size-2.5 rounded-full border-2 border-background bg-primary" />
            </span>
          </span>
          <span className="hidden min-w-0 flex-col leading-none sm:flex">
            <span className="truncate text-sm font-semibold tracking-tight text-foreground">Sahil Bansal</span>
            <span className="mt-1 truncate text-micro font-medium uppercase tracking-[0.14em] text-muted-foreground">Platform · DevOps · SRE</span>
          </span>
        </Link>

        {/* Routes */}
        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-0.5 rounded-full border border-border/70 bg-card/70 p-1 shadow-e1 backdrop-blur">
            {navLinks.map((nav) => {
              const active = isNavActive(currentPathname, hash, nav.href);
              return (
                <li key={nav.href} className="relative">
                  <Link
                    href={nav.href}
                    title={nav.title}
                    aria-current={currentFor(nav.href, active)}
                    className={cn(
                      "relative z-10 inline-flex h-8 items-center rounded-full px-4 text-sm font-medium transition-colors duration-200",
                      active ? "text-background" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {active && (
                      <m.span
                        layoutId="activeNav"
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 rounded-full bg-foreground shadow-e1"
                        transition={TAB_SPRING}
                      />
                    )}
                    {nav.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Tools */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1 rounded-full border border-border/70 bg-card/70 px-1.5 py-1 shadow-e1 backdrop-blur sm:gap-2 sm:px-2">
            {showViewToggle && (
              <div className="hidden items-center min-[380px]:flex">
                <ViewModeToggle />
                <div className="mx-1 h-4 w-px bg-border/60" />
              </div>
            )}
            <VisitStats />
            <TerminalToggle />
            <ChatToggle />
          </div>
          <button
            className="touch-target inline-flex size-10 items-center justify-center rounded-full border border-border/70 bg-card/70 text-foreground shadow-e1 transition-colors hover:bg-secondary lg:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
          >
            <Icon name={mobileMenuOpen ? "close" : "menu"} size={20} />
          </button>
          {/* Pull-cord light, hanging from the top of the screen beside the toolbar */}
          <ThemeToggle />
        </div>
      </div>

      {/* Phones and tablets: a full-screen sheet of oversized links */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <m.nav
            id="mobile-menu"
            aria-label="Mobile"
            initial={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }}
            animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)" }}
            exit={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-x-0 top-full z-40 flex h-[calc(100dvh-100%)] flex-col overflow-y-auto border-t border-border/60 bg-background px-5 pb-8 pt-6 lg:hidden"
          >
            <ul className="flex flex-col">
              {navLinks.map((nav, i) => {
                const active = isNavActive(currentPathname, hash, nav.href);
                return (
                  <m.li
                    key={nav.href}
                    initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: prefersReducedMotion ? 0 : 0.06 + i * 0.05, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="border-b border-border/60"
                  >
                    <Link
                      href={nav.href}
                      title={nav.title}
                      aria-current={currentFor(nav.href, active)}
                      onClick={() => setMobileMenuOpen(false)}
                      className="group flex items-center justify-between py-4"
                    >
                      <span className={cn("title text-[2.6rem] leading-none", active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>
                        {nav.name}
                      </span>
                      <Icon
                        name="arrow_forward"
                        size={22}
                        className={cn("transition-transform duration-quick group-hover:translate-x-1", active ? "text-primary" : "text-muted-foreground")}
                      />
                    </Link>
                  </m.li>
                );
              })}
            </ul>

            {showViewToggle && (
              <div className="mt-6 flex items-center justify-between rounded-2xl border border-border/70 bg-card px-4 py-3">
                <span className="text-sm font-medium text-muted-foreground">Portfolio view</span>
                <ViewModeToggle />
              </div>
            )}

            <div className="mt-auto flex items-end justify-between gap-4 pb-16 pt-10">
              <div>
                <p className="text-micro font-semibold uppercase tracking-[0.14em] text-muted-foreground">Gurugram, India</p>
                <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">{clock} IST</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/35 bg-accent-soft px-3 py-1.5 text-micro font-semibold uppercase tracking-[0.12em] text-accent-text">
                <span className="size-1.5 rounded-full bg-primary" />
                Open to work
              </span>
            </div>
          </m.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
