import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const route = vi.hoisted(() => ({ path: "/", segments: [] as string[] }));
vi.mock("next/navigation", () => ({ usePathname: () => route.path, useSelectedLayoutSegments: () => route.segments }));
vi.mock("@/components/ThemeToggle", () => ({ default: () => null }));
vi.mock("@/components/TerminalToggle", () => ({ default: () => null }));
vi.mock("@/components/ReaderMeter", () => ({ default: () => null }));
vi.mock("@/components/SoundToggle", () => ({ default: () => null }));

import Header from "@/components/Header";

/** The pages marked as current in the server's HTML. */
const current = (path: string) => {
  route.path = path;
  const html = renderToStaticMarkup(createElement(Header));
  return [...html.matchAll(/<a[^>]*aria-current="page"[^>]*href="([^"]*)"|<a[^>]*href="([^"]*)"[^>]*aria-current="page"/g)].map((m) => m[1] ?? m[2]);
};

afterEach(() => {
  route.path = "/";
  route.segments = [];
});

describe("the site header in the server's HTML", () => {
  // Vercel's timed rebuild of the home page renders it as "/index"
  it.each(["/", "/index"])("marks Home as current when the home page renders as %s", (path) => {
    expect(current(path)).toEqual(["/"]);
  });

  // the prerendered 404 page claims the home page's path
  it("marks nothing on the missing page", () => {
    route.segments = ["/_not-found"];
    expect(current("/")).toEqual([]);
  });

  it("marks a section's own pages, and only that section", () => {
    expect(current("/blog")).toEqual(["/blog"]);
    expect(current("/projects/merchant-platform")).toEqual(["/projects"]);
    expect(current("/recruiter")).toEqual([]);
  });

  it("is never hidden: every page has this one bar", () => {
    route.path = "/";
    expect(renderToStaticMarkup(createElement(Header)).match(/<header[^>]*>/)![0]).not.toMatch(/inert|translate/);
  });
});
