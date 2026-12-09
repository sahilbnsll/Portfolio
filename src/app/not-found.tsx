import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <section className="relative isolate overflow-hidden">
      {/* a manga impact frame: speed lines rushing in, and the sound the missing page made */}
      <span aria-hidden className="speed-lines absolute inset-0 -z-10" />
      <div className="container-page flex min-h-[78svh] flex-col justify-center pb-16 pt-32">
        <p
          aria-hidden
          className="sfx mb-6 -rotate-6 self-start text-[clamp(4.5rem,16vw,10rem)]"
        >
          404!
        </p>
        <p className="comic-caption mb-5 self-start">Error 404</p>
        <h1 className="display max-w-3xl text-[clamp(2.75rem,8vw,6.5rem)]">
          This route returned{" "}
          <span className="italic text-accent">nothing.</span>
        </h1>
        <pre
          aria-hidden
          className="comic-panel mt-8 max-w-xl overflow-x-auto rounded-md bg-term p-5 font-mono text-sm leading-relaxed text-term-fg"
        >
          <span className="text-term-accent">$</span> curl -I sahilbansal.net
          {"\n"}
          <span className="text-term-error">HTTP/2 404</span>
          {"\n"}
          <span className="text-term-muted">
            # the page moved, or never existed
          </span>
        </pre>
        <p className="mt-8 max-w-prose text-ink-2">
          The link may be old or mistyped. These are good places to start again:
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className="btn-primary">
            Back home
          </Link>
          <Link href="/projects" className="btn-ghost">
            Case studies
          </Link>
          <Link href="/blog" className="btn-ghost">
            Writing
          </Link>
        </div>
      </div>
    </section>
  );
}
