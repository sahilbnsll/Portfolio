"use client";

/**
 * Project morph card, adapted from the "Reading Morph Card".
 *
 * At rest: the project's picture full bleed, its category, title and two results over it, and a
 * frosted "Case study" pill. On hover, keyboard focus or a tap, it morphs into a light face: the
 * picture insets into a rounded frame, the title slides out from under it (changing ink exactly at
 * the frame's edge), the summary and results rise in, and the pill drops to the bottom as a solid
 * button. All of it is one CSS transition of --o (see project-morph-card.css), so it stays smooth
 * without script per frame, and reduced motion simply swaps the faces.
 *
 * On touch the first tap opens the card and the second follows the link; a tap elsewhere closes it.
 */

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Image from "@/components/ui/image";
import "./project-morph-card.css";

export type MorphCardProject = {
  name: string;
  category: string;
  summary: string;
  image?: string;
  href: string;
  metrics: string[];
};

/** Bold the first number-like run in a result ("Cut AWS spend <b>40%</b>"). */
function emphasise(metric: string): ReactNode {
  const m = metric.match(
    /[<~>]?\$?\d[\d.,]*\s?(?:%|ms|min|sec|s\b|K\+?|k\+?|\+|x)?(?:\s?(?:→|->)\s?[<~]?\d[\d.,]*\s?(?:%|ms|min|sec|s\b)?)?/,
  );
  if (!m || m.index === undefined) return metric;
  return (
    <>
      {metric.slice(0, m.index)}
      <strong>{m[0]}</strong>
      {metric.slice(m.index + m[0].length)}
    </>
  );
}

export default function ProjectMorphCard({
  project,
  priority = false,
  sizes = "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw",
}: {
  project: MorphCardProject;
  priority?: boolean;
  sizes?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [tapped, setTapped] = useState(false);
  const open = hover || focus || tapped;

  // A tap outside closes a card opened by tapping.
  useEffect(() => {
    if (!tapped) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setTapped(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [tapped]);

  const titleId = `pmc-${project.href.replace(/[^a-z0-9]+/gi, "-")}`;
  const results = project.metrics.slice(0, 4);

  return (
    <article
      ref={ref}
      className="pmc"
      data-open={open}
      aria-labelledby={titleId}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocus(false);
      }}
      onClick={() => {
        if (!open) setTapped(true);
      }}
    >
      <div className="pmc-frame">
        {project.image && (
          <Image
            src={project.image}
            alt=""
            fill
            sizes={sizes}
            priority={priority}
            className="object-cover"
          />
        )}
        <span aria-hidden className="pmc-shade" />
      </div>

      <p aria-hidden className="pmc-title pmc-title-light">
        {project.name}
      </p>

      <p className="pmc-cat">{project.category}</p>

      {results.length > 0 && (
        <ul aria-hidden className="pmc-stats">
          {results.slice(0, 2).map((r) => (
            <li key={r}>{emphasise(r)}</li>
          ))}
        </ul>
      )}

      <div className="pmc-body">
        <h3 id={titleId} className="pmc-title">
          {project.name}
        </h3>
        <div className="pmc-open">
          <p className="pmc-summary">{project.summary}</p>
          {results.length > 0 && (
            <ul aria-label="Results" className="pmc-open-stats">
              {results.slice(0, 3).map((r) => (
                <li key={r}>{emphasise(r)}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <span aria-hidden className="pmc-cta">
        Case study
        <span className="pmc-cta-mark">
          <ArrowUpRight className="size-3.5" strokeWidth={2.25} />
        </span>
      </span>
      <Link
        href={project.href}
        className="pmc-stretch"
        aria-label={`Read the case study: ${project.name}`}
      />
    </article>
  );
}
