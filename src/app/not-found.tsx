import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import NotFoundScene from "@/components/three/scenes/NotFoundScene";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you're looking for doesn't exist. Head back to Sahil Bansal's portfolio for projects, writing and contact details.",
  robots: { index: false, follow: true },
  // No canonical: it would otherwise inherit the home page's.
  alternates: { canonical: null },
};

export default function NotFound() {
  return (
    <section className="flex min-h-[70vh] items-center justify-center py-16 font-sans text-foreground">
      <div className="container mx-auto px-4">
        <div className="mx-auto w-full text-center sm:w-10/12 md:w-8/12">
          <h1 className="font-serif text-6xl font-bold text-foreground sm:text-7xl md:text-8xl">404</h1>
          {/* A packet lost between two networks; a still drawing without WebGL. */}
          <NotFoundScene className="mx-auto mt-2 h-[200px] w-full sm:h-[260px] md:h-[300px]" />
          <div className="mt-2">
            <h2 className="mb-3 font-serif text-2xl font-semibold text-foreground sm:text-3xl">
              Looks like you&apos;re lost
            </h2>
            <p className="mx-auto mb-6 max-w-md text-sm text-muted-foreground sm:mb-5 sm:text-base">
              The page or route you are looking for does not exist or has been relocated.
            </p>
            <Button variant="default" asChild className="my-4 shadow-e2">
              <Link href="/">Go to Home</Link>
            </Button>
            <p className="mt-6 font-mono text-micro uppercase tracking-widest text-muted-foreground">Or try one of these</p>
            <nav aria-label="Pages" className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {[
                { href: "/projects", label: "Projects" },
                { href: "/blog", label: "Blog" },
                { href: "/resume", label: "Resume" },
                { href: "/contact", label: "Contact" },
              ].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="rounded-full border border-border/70 bg-card/60 px-4 py-1.5 text-sm text-foreground transition-colors hover:border-foreground/30 hover:bg-card"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </section>
  );
}
