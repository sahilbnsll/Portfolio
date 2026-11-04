"use client";

import Link from "next/link";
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

export default function Header() {
  const pathname = usePathname();
  const currentPathname = pathname ?? "";
  const prefersReducedMotion = usePrefersReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hash, setHash] = useState("");
  const showViewToggle = currentPathname === "/" || currentPathname === "/resume";

  useEffect(() => {
    setHash(activeHash());
    const onHash = () => setHash(activeHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    setHash(activeHash());
  }, [pathname]);

  // Reactive Resume's header behaviour: slide away while scrolling down past the top,
  // come back the moment you scroll up. One passive listener, at most one update per frame.
  const [hidden, setHidden] = useState(false);
  // Once the page has scrolled, the header floats a little higher: deeper glass and a soft shadow.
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
          // On the home page the MacBook intro uses the first stretch of scroll; the page (and
          // this header) only starts moving after it, so count from there.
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
      className={`sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-lg [transition:transform_250ms_var(--ease-out-strong),box-shadow_350ms_ease,background-color_350ms_ease] data-[hidden=true]:-translate-y-full data-[lifted=true]:bg-background/65 data-[lifted=true]:backdrop-blur-2xl data-[lifted=true]:shadow-[0_14px_34px_-22px_rgba(0,0,0,0.45)] ${
        prefersReducedMotion ? "" : "animate-slide-down-fade-in"
      }`}
    >
      <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6 sm:py-4 md:px-8 lg:px-10">
        <nav aria-label="Primary" className="flex items-center justify-between gap-3">
          <ul className="hidden flex-wrap items-center gap-x-5 gap-y-1 lg:flex xl:gap-x-7">
            {navLinks.map((nav, id) => {
              const active = isNavActive(currentPathname, hash, nav.href);
              const linkClass = `relative inline-block py-1 text-sm font-medium tracking-wide transition-colors duration-300 ${
                active
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`;
              return (
                <li key={id} className="relative">
                  <Link
                    href={nav.href}
                    title={nav.title}
                    aria-current={currentFor(nav.href, active)}
                    className={linkClass}
                  >
                    {nav.name}
                    {active && (
                      <m.span
                        layoutId="activeNav"
                        aria-hidden="true"
                        className="absolute -bottom-[21px] left-0 right-0 h-[2px] bg-foreground"
                        transition={TAB_SPRING}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <button
            className="touch-target rounded-full border border-border/60 bg-background/70 p-2.5 text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-foreground lg:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
          >
            <Icon name={mobileMenuOpen ? "close" : "menu"} size={20} />
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1 rounded-full border border-border/60 bg-background/70 px-1.5 py-1 shadow-sm sm:gap-2 sm:px-2">
              {showViewToggle && (
                <div className="hidden min-[380px]:flex items-center">
                  <ViewModeToggle />
                  <div className="mx-1 h-4 w-px bg-border/60" />
                </div>
              )}
              <VisitStats />
              <TerminalToggle />
              <ChatToggle />
            </div>
            {/* Pull-cord light, hanging from the top of the screen beside the toolbar */}
            <ThemeToggle />
          </div>
        </nav>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <m.nav
            id="mobile-menu"
            aria-label="Mobile"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden border-t border-border/40 bg-background/95 backdrop-blur-md lg:hidden"
          >
            <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6 md:px-8 lg:px-10">
              <ul className="flex flex-col gap-2 rounded-2xl border border-border/50 bg-card/60 p-2 shadow-lg">
                {showViewToggle && (
                  <li className="flex items-center justify-between border-b border-border/40 px-3 py-2">
                    <span className="text-xs font-medium text-muted-foreground">Portfolio View</span>
                    <ViewModeToggle />
                  </li>
                )}
                {navLinks.map((nav, id) => {
                  const active = isNavActive(currentPathname, hash, nav.href);
                  const mobileClass = `block rounded-lg px-4 py-3 text-sm font-medium transition duration-200 ${
                    active
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                  }`;
                  return (
                    <li key={id}>
                      <Link
                        href={nav.href}
                        title={nav.title}
                        aria-current={currentFor(nav.href, active)}
                        onClick={() => setMobileMenuOpen(false)}
                        className={mobileClass}
                      >
                        {nav.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </m.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
