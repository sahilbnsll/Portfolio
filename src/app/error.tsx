"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="container-page flex min-h-[70svh] flex-col justify-center pb-16 pt-32" role="alert">
      <p aria-hidden className="sfx mb-6 -rotate-3 self-start text-[clamp(3.5rem,11vw,7rem)]">
        Krrk!
      </p>
      <p className="comic-caption mb-5 self-start">Something broke</p>
      <h1 className="display max-w-3xl text-[clamp(2.5rem,7vw,5.5rem)]">
        This page hit an error. <span className="italic text-accent">It&apos;s on me.</span>
      </h1>
      <p className="mt-6 max-w-prose text-ink-2">
        Try again. If it keeps happening, the rest of the site should still work.
        {error.digest && <span className="mt-2 block font-mono text-xs text-ink-3">Reference: {error.digest}</span>}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/" className="btn-ghost">
          Back home
        </Link>
      </div>
    </section>
  );
}
