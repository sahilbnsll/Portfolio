"use client";

import { useRef } from "react";
import { m } from "framer-motion";
import { usePathname } from "next/navigation";
import { EASE_OUT_STRONG } from "@/lib/motion";

/**
 * PageTransition
 * ─────────────
 * On navigation the new page rises 16px into place over 450ms on the strong ease-out (it
 * started as Reactive Resume's 6px entry; made bolder). The very first page load is not animated.
 *
 * No AnimatePresence / exit animation on purpose: in the App Router the page content
 * swaps the moment you navigate, so an "exiting" copy would already show the new page,
 * which then fades out and back in (a double flash). Entering only means nothing ever
 * blanks out between pages.
 *
 * No permanent `will-change`: on a page this tall it would keep the whole document on
 * one huge GPU layer after the animation ends. Framer promotes it only while animating.
 */
export default function PageTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const firstPath = useRef(pathname);
  const navigated = useRef(false);
  if (pathname !== firstPath.current) navigated.current = true;

  return (
    <m.div
      key={pathname}
      initial={navigated.current ? { opacity: 0, y: 16, scale: 0.995, rotateX: 1.5, transformPerspective: 1400 } : false}
      animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
      transition={{ duration: 0.45, ease: EASE_OUT_STRONG }}
    >
      {children}
    </m.div>
  );
}
