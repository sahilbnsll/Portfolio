import type { ReactNode } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/seo";
import "@/app/prose.css";

const DOCS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/cookies", label: "Cookies" },
];

/** Shared frame for the privacy, terms and cookie pages: a summary box, then the long form. */
export default function LegalPage({
  path,
  eyebrow,
  title,
  updated,
  summary,
  children,
}: {
  path: string;
  eyebrow: string;
  title: string;
  updated: string;
  summary: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <JsonLd data={breadcrumbSchema([[eyebrow, path]])} />
      <PageHeader eyebrow={eyebrow} title={title} bubble="The short version comes first." lead={<p className="font-mono text-sm">Last updated {updated}</p>}>
        <nav aria-label="Policies" className="mt-8 flex flex-wrap gap-2.5">
          {DOCS.map((d) => (
            <Link
              key={d.href}
              href={d.href}
              aria-current={d.href === path ? "page" : undefined}
              className="chip"
            >
              {d.label}
            </Link>
          ))}
        </nav>
      </PageHeader>
      <div className="container-page pb-12">
        <div className="max-w-prose">
          {/* the plain-words version, said as a speech bubble */}
          <aside aria-label="In short" className="speech mb-14 !p-6 sm:!p-8">
            <p className="comic-caption mb-4">In short</p>
            <div className="space-y-2 leading-relaxed">{summary}</div>
          </aside>
          <div className="prose-site">{children}</div>
        </div>
      </div>
    </>
  );
}
