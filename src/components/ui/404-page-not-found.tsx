"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";

export function NotFoundPage() {
  return (
    <section className="bg-background text-foreground font-sans min-h-[70vh] flex items-center justify-center py-16">
      <div className="container mx-auto px-4">
        <div className="flex justify-center">
          <div className="w-full sm:w-10/12 md:w-8/12 text-center">
            <div
              className="bg-[url(https://cdn.21st.dev/assets/mirror/35/354f63f88b57aceea4536df0c0cff0c3592aa46fe887ff910751fefc12f3e76c.gif)] h-[220px] sm:h-[300px] md:h-[360px] bg-center bg-no-repeat bg-contain"
              aria-hidden="true"
            >
              <h1 className="text-center font-serif font-bold text-foreground text-6xl sm:text-7xl md:text-8xl pt-6 sm:pt-8">
                404
              </h1>
            </div>

            <div className="mt-[-40px]">
              <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-foreground mb-3">
                Looks like you&apos;re lost
              </h2>
              <p className="mb-6 text-muted-foreground sm:mb-5 max-w-md mx-auto text-sm sm:text-base">
                The page or route you are looking for does not exist or has been relocated.
              </p>

              <Button
                variant="default"
                asChild
                className="my-4 shadow-e2"
              >
                <Link href="/">Go to Home</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
