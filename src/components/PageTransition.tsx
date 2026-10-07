"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { D2, EASE } from "@/lib/motion";

/**
 * PageTransition
 * ─────────────
 * On navigation the new page fades up 6px over d2 (200ms) on the shared ease, the same
 * entry Reactive Resume uses. The very first page load is not animated.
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
    <motion.div
      key={pathname}
      initial={navigated.current ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: D2, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
