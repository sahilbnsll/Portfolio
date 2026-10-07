"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";

/**
 * PageTransition
 * ─────────────
 * Wraps every page in a subtle fade + 14px upward slide.
 * Uses pathname as the AnimatePresence key so every navigation
 * triggers an exit → enter cycle.
 *
 * Kept deliberately short so it feels snappy, not theatrical: the old page leaves in
 * 150ms (the new one waits for it), then the new page settles in over 280ms.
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

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6, transition: { duration: 0.15, ease: [0.4, 0, 1, 1] } }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
