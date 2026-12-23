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

const headerTag = (path: string) => {
  route.path = path;
  return renderToStaticMarkup(createElement(Header)).match(/<header[^>]*>/)![0];
};

afterEach(() => {
  route.path = "/";
  route.segments = [];
});

describe("the site header in the server's HTML", () => {
  // Vercel's timed rebuild of the home page renders it as "/index"
  it.each(["/", "/index"])("is out of view over the hero when the home page renders as %s", (path) => {
    expect(headerTag(path)).toContain("md:-translate-y-full");
    expect(headerTag(path)).toContain("inert");
  });

  // the prerendered 404 page claims the home page's path
  it("is in view on the missing page", () => {
    route.segments = ["/_not-found"];
    expect(headerTag("/")).not.toContain("md:-translate-y-full");
    expect(headerTag("/")).not.toContain("inert");
  });

  it("is in view on every other page", () => {
    expect(headerTag("/blog")).not.toContain("md:-translate-y-full");
    expect(headerTag("/blog")).not.toContain("inert");
  });
});
