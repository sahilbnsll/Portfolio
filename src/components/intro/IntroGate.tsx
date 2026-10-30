"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Renders its children on the home page only. Server-rendered too (usePathname works there), so
 *  the intro is in the first HTML and the first paint already shows the closed laptop. */
export default function IntroGate({ children }: { children: ReactNode }) {
  return usePathname() === "/" ? <>{children}</> : null;
}
