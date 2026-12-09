import type { ReactNode } from "react";

/**
 * The top of every inner page, drawn as a manga title page: a comic caption, a large serif title and
 * an optional lead, with screentone shading fading in from the right edge.
 */
export default function PageHeader({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="relative isolate">
      <span aria-hidden className="screentone-fade absolute inset-y-0 right-0 -z-10 w-full md:w-2/3" />
      <div className="container-page pb-12 pt-32 sm:pt-36">
        <p className="comic-caption mb-6">{eyebrow}</p>
        <h1 className="display max-w-4xl text-[clamp(2.6rem,7vw,5.75rem)]">{title}</h1>
        {lead && <div className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-2">{lead}</div>}
        {children}
      </div>
    </header>
  );
}
