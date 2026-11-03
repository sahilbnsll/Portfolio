"use client";

import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import GlobeFallback from "./globe/GlobeFallback";

// The 3D part comes in its own chunk, in the browser only; the CSS globe stands in until then.
const GlobeLive = dynamic(() => import("./globe/GlobeLive"), {
  ssr: false,
  loading: () => <GlobeFallback />,
});

/** The contact page's globe: home in Gurugram, arcs out to remote work. Decorative; the page's text says the same. */
export default function ContactGlobe({ className }: { className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <GlobeLive />
    </div>
  );
}
