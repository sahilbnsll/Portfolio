"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { GitHubContributions } from "@/lib/github-contributions";

/**
 * The GitHub contribution calendar (a year of days), fetched by the server home page and
 * handed to the client once. Both the hero's GitHub hover card (ProfileLinks) and the
 * skyline section read it from here: passing it as a prop to each island serialized the
 * 366-day array twice into the page (Phase 4 measurement).
 */
const ContributionsContext = createContext<GitHubContributions | null>(null);

export function ContributionsProvider({ value, children }: { value: GitHubContributions | null; children: ReactNode }) {
  return <ContributionsContext.Provider value={value}>{children}</ContributionsContext.Provider>;
}

export const useContributions = () => useContext(ContributionsContext);
