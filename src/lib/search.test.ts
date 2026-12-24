import { describe, expect, it } from "vitest";
import { grouped, search } from "./search";
import { searchIndex } from "./search-index";

const items = searchIndex();
const first = (q: string) => search(items, q)[0];

describe("site search", () => {
  it("finds the obvious thing first", () => {
    expect(first("resume").href).toBe("/resume");
    expect(first("cv").href).toBe("/resume");
    expect(first("aws bill").href).toBe("/aws-savings");
    expect(first("on call").href).toBe("/on-call");
    expect(first("contact").href).toBe("/contact");
  });

  it("knows short names", () => {
    expect(search(items, "k8s").length).toBeGreaterThan(2);
    expect(search(items, "tf").some((i) => /terraform/i.test(i.title))).toBe(true);
  });

  it("needs every word", () => {
    expect(search(items, "kubernetes zzzz")).toEqual([]);
    expect(search(items, "   ")).toEqual([]);
    expect(() => search(items, "c++ (a[")).not.toThrow();
  });

  it("indexes only links that go somewhere, once each", () => {
    for (const i of items) expect(i.href).toMatch(/^(\/|https:\/\/)/);
    const keys = items.map((i) => `${i.kind}|${i.title}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(items.length).toBeGreaterThan(60);
  });

  it("keeps the best match's group on top", () => {
    const g = grouped(search(items, "terraform"));
    expect(g[0].items[0]).toBe(search(items, "terraform")[0]);
  });
});
