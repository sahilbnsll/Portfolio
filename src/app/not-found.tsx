import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page of sahilbansal.net does not exist, or it has moved. The case studies and the writing are a click away.",
  robots: { index: false, follow: true },
  // not the root layout's: a missing page must not name the home page as its canonical address
  alternates: { canonical: null },
  openGraph: { type: "website", siteName: "Sahil Bansal", title: "Page not found | Sahil Bansal", description: "This page does not exist, or it has moved." },
};

/**
 * The missing chapter: a manga page of four panels. An impact panel with the sound the page made, a
 * narration box with the request that failed, the reader's line in a speech bubble, and the way out.
 */
export default function NotFound() {
  return (
    <section aria-labelledby="nf-title" className="container-page pb-16 pt-28 sm:pt-32">
      <div className="manga-sheet md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* panel 1: impact */}
        <div className="manga-cell relative isolate flex min-h-[22rem] flex-col justify-end p-6 sm:p-10 md:row-span-2">
          <span aria-hidden className="speed-lines absolute inset-0 -z-10" />
          <p aria-hidden className="sfx mb-6 -rotate-6 self-start text-[clamp(4.5rem,14vw,9rem)]">
            404!
          </p>
          <p className="comic-caption mb-5 self-start">Vol. 404 · Page missing</p>
          <h1 id="nf-title" className="display max-w-2xl text-[clamp(2.5rem,6.5vw,5rem)]">
            This route returned <span className="italic text-accent">nothing.</span>
          </h1>
        </div>

        {/* panel 2: narration and the failed request */}
        <div className="manga-cell p-6 sm:p-8">
          <p className="narration">Meanwhile, at the edge of the routing table…</p>
          <pre
            aria-hidden
            className="mt-5 overflow-x-auto rounded-md border-2 border-frame bg-term p-4 font-mono text-sm leading-relaxed text-term-fg"
          >
            <span className="text-term-accent">$</span> curl -I sahilbansal.net
            {"\n"}
            <span className="text-term-error">HTTP/2 404</span>
            {"\n"}
            <span className="text-term-muted"># the page moved, or never existed</span>
          </pre>
        </div>

        {/* panel 3: the reader's line */}
        <div className="manga-cell p-6 pb-10 sm:p-8 sm:pb-12">
          <p className="speech max-w-sm text-lg font-semibold">
            The link may be old or mistyped. Every other volume is still here.
          </p>
        </div>

        {/* panel 4: the way out */}
        <nav aria-label="Where to next" className="manga-cell p-6 sm:p-8 md:col-span-2">
          <p className="comic-caption">Turn to</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/" className="btn-primary">
              Back home
            </Link>
            <Link href="/projects" className="btn-ghost">
              Case studies
            </Link>
            <Link href="/blog" className="btn-ghost">
              Writing
            </Link>
            <Link href="/contact" className="btn-ghost">
              Contact
            </Link>
          </div>
        </nav>
      </div>
    </section>
  );
}
