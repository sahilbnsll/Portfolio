"use client";

import { useEffect } from "react";
import { count } from "@/lib/count";

/** Counts résumé downloads and clicks on the email address wherever the links are. Totals only (lib/count.ts). */
export default function CountClicks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element | null)?.closest?.("a[href]")?.getAttribute("href") ?? "";
      if (/^\/resume\.pdf/.test(href)) count("resume-download");
      else if (/^mailto:[^?]/.test(href)) count("email-click");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
