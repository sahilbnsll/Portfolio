import { describe, expect, it } from "vitest";
import { kindOf, parseStamps } from "./stamps";

describe("reading stamps", () => {
  it("knows which pages have one", () => {
    expect(kindOf("/projects/iac-migration")).toBe("read");
    expect(kindOf("/blog/x")).toBe("read");
    expect(kindOf("/on-call")).toBe("use");
    for (const p of ["/", "/projects", "/blog", "/contact", "/blog/a/b"]) expect(kindOf(p)).toBeNull();
  });
  it("survives anything in storage", () => {
    for (const bad of [null, "", "{", "[]", "3", "null"]) expect(parseStamps(bad)).toEqual({});
    expect(parseStamps('{"/blog/x":5,"/contact":5,"/blog/y":"no"}')).toEqual({ "/blog/x": 5 });
  });
});
