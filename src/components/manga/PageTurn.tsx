"use client";

/**
 * Moving between pages turns the page, like reading a printed volume. A click on a link to another
 * page of this site is taken over: the browser snapshots the current page (View Transitions), the
 * router loads the next one, and the old page turns over on its left edge to show the new page
 * underneath, with a paper rustle (lib/sfx, muted with the rest). The header and the chat button
 * stay where they are.
 *
 * The old page stays on screen until the new one is ready, so nothing flashes or jumps in between.
 * Links within the page glide when their target is near; a far one (the volume rail, "back to top"
 * from the end of the home page) turns the page too, rather than rushing past thousands of pixels.
 *
 * Browsers without View Transitions, readers who prefer reduced motion, new tabs, downloads, links
 * to files and links followed from the keyboard within a page all behave exactly as before.
 */

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { usePagePath } from "@/hooks/usePagePath";

type DocVT = Document & {
  startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void> };
};

/** How long a turn may wait for the next page before it gives up and shows whatever is there. */
const MAX_WAIT_MS = 2500;

/** Links within a page: up to this many screens away the page glides there; beyond it, it turns. */
const GLIDE_SCREENS = 4;

/** Goes to a #target on this page. False when there is nothing to go to (the browser then decides). */
function jump(hash: string, doc: DocVT): boolean {
  const target = document.getElementById(decodeURIComponent(hash.slice(1)));
  if (!target) return false;
  const far = Math.abs(target.getBoundingClientRect().top) > window.innerHeight * GLIDE_SCREENS;
  history.pushState(history.state, "", hash);
  const land = (behavior: ScrollBehavior) => target.scrollIntoView({ behavior, block: "start" });
  if (far && typeof doc.startViewTransition === "function") {
    document.documentElement.dataset.turn = "";
    const turn = doc.startViewTransition(async () => land("instant"));
    turn.finished.finally(() => delete document.documentElement.dataset.turn);
  } else land(far ? "instant" : "smooth");
  // the next Tab continues from the target, as it does after an ordinary jump
  if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus({ preventScroll: true });
  return true;
}

export default function PageTurn() {
  const router = useRouter();
  const pathname = usePagePath();
  const done = useRef<(() => void) | null>(null);

  // the new page has rendered: let the turn play
  useEffect(() => {
    done.current?.();
    done.current = null;
  }, [pathname]);

  useEffect(() => {
    const doc = document as DocVT;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download") || "noTurn" in a.dataset) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname) {
        // e.detail is 0 for the keyboard: the skip link and tabbed links jump natively
        if (url.hash.length > 1 && e.detail > 0 && jump(url.hash, doc)) e.preventDefault();
        return;
      }
      if (typeof doc.startViewTransition !== "function") return;
      // files and endpoints (resume.pdf, feed.xml, /api) are not pages
      if (/\.[a-z0-9]{2,5}$/i.test(url.pathname) || url.pathname.startsWith("/api/")) return;

      e.preventDefault();
      const html = document.documentElement;
      html.dataset.turn = "";
      const turn = doc.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            const timer = window.setTimeout(resolve, MAX_WAIT_MS);
            done.current = () => {
              window.clearTimeout(timer);
              resolve();
            };
            router.push(url.pathname + url.search + url.hash);
          }),
      );
      turn.finished.finally(() => delete html.dataset.turn);
    };
    // capture: decide before next/link does, so a turned link is not also followed by Link
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
