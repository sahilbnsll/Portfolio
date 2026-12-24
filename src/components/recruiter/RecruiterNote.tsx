"use client";

import Link from "next/link";
import { BriefcaseBusiness } from "lucide-react";
import { usePagePath } from "@/hooks/usePagePath";
import { cn } from "@/lib/utils";

/** One line that says the site has a recruiter mode, for the places a recruiter is likely to look; not in that mode itself. */
export default function RecruiterNote({ className }: { className?: string }) {
  const pathname = usePagePath();
  if (pathname === "/recruiter") return null;
  return (
    <p className={cn("flex items-center gap-2 text-sm text-ink-2", className)}>
      <BriefcaseBusiness aria-hidden className="size-4 shrink-0" />
      <span>
        Hiring?{" "}
        <Link
          href="/recruiter"
          className="inline-flex min-h-9 items-center font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
        >
          Switch to recruiter mode
        </Link>
      </span>
    </p>
  );
}
