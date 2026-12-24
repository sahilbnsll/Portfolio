import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Image from "@/components/ui/image";
import "./case-pages.css";

/**
 * The case studies as two pages of a comic. Production work opens on a splash panel the width of the
 * page and carries on in pairs; side projects follow in smaller panels. Every panel is one link: its
 * picture, printed in ink until you point at it, and the result it is known for lettered across the
 * edge of the frame. No script: layout and motion are all in case-pages.css.
 */
export type Case = {
  slug: string;
  name: string;
  figure: string;
  label: string;
  row: "production" | "side";
  category: string;
  summary: string;
  href: string;
  image?: string;
  /** the picture's own background colour, for the space around it */
  mat?: string;
  /** fills the frame, cropping its edges, instead of sitting whole on the mat */
  fill?: boolean;
  more: string[];
};

const PAGES = [
  { id: "production", title: "From production", note: "Systems other people depend on." },
  { id: "side", title: "Built on the side", note: "Tools for myself, sites for other people." },
] as const;

export default function CasePages({ cases }: { cases: Case[] }) {
  return (
    <>
      {PAGES.map((page) => {
        const list = cases.filter((c) => c.row === page.id);
        return (
          <section key={page.id} aria-labelledby={`cases-${page.id}`} className="container-page pb-20">
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
              <h2 id={`cases-${page.id}`} className="display text-[clamp(1.9rem,3.6vw,2.9rem)]">
                {page.title}
              </h2>
              <p className="text-ink-2">{page.note}</p>
            </div>
            <ul className={`manga-sheet case-page case-page-${page.id}`}>
              {list.map((c, i) => {
                const splash = page.id === "production" && i === 0;
                return (
                  <li key={c.slug} id={c.slug} className="manga-cell case" data-splash={splash || undefined}>
                    <Link href={c.href} className="case-link">
                      <span className="case-art">
                        <span className="case-print" style={{ backgroundColor: c.mat }}>
                          {c.image && (
                            <Image
                              src={c.image}
                              alt=""
                              fill
                              priority={splash}
                              sizes={
                                splash
                                  ? "(min-width: 1024px) 760px, 94vw"
                                  : page.id === "side"
                                    ? "(min-width: 1024px) 420px, (min-width: 640px) 47vw, 94vw"
                                    : "(min-width: 1024px) 700px, (min-width: 640px) 47vw, 94vw"
                              }
                              className={c.fill ? "object-cover" : "object-contain"}
                            />
                          )}
                        </span>
                      </span>
                      <span className="case-copy">
                        <span className="sfx case-figure">{c.figure}</span>
                        <span className="case-label">{c.label}</span>
                        <h3 className="display case-title">{c.name}</h3>
                        <span className="case-summary">{c.summary}</span>
                        {splash && c.more.length > 0 && (
                          <span className="case-more">
                            {c.more.map((m) => (
                              <span key={m}>{m}</span>
                            ))}
                          </span>
                        )}
                        <span className="case-foot">
                          <span className="case-category">{c.category}</span>
                          <span className="case-read">
                            Read it <ArrowRight aria-hidden className="size-4" />
                          </span>
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
