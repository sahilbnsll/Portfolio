"use client";

import { motion } from "framer-motion";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { D3, EASE } from "@/lib/motion";

interface SectionHeaderProps {
  title: string;
  description: string;
}

/**
 * Section title and one-line description, matching the other home sections. Arrives with the
 * site's standard short rise (was a 100px slide from the left, which read as jumpy).
 */
export default function SectionHeader({ title, description }: SectionHeaderProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const hasDescription = description.trim().length > 0;

  const body = (
    <>
      <h2 className="title text-2xl sm:text-3xl">{title}</h2>
      {hasDescription ? <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
    </>
  );

  if (prefersReducedMotion) return <div>{body}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: D3, ease: EASE }}
    >
      {body}
    </motion.div>
  );
}
