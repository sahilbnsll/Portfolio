import { describe, expect, it } from "vitest";
import { llmsFullText, llmsText } from "./llms";
import { PROJECTS } from "./projects";

describe("llms.txt and llms-full.txt", () => {
  const short = llmsText();
  const full = llmsFullText();

  it("lists every case study, and the full text has the detail", () => {
    for (const p of PROJECTS) {
      expect(short).toContain(p.name);
      expect(full).toContain(`### ${p.name}`);
    }
    expect(full).toContain("Problem:");
    expect(full).toContain("## Recommendations");
    expect(short).toContain("/llms-full.txt");
  });

  it("never prints a broken value", () => {
    for (const text of [short, full]) expect(text).not.toMatch(/undefined|\[object Object\]|NaN/);
  });

  it("keeps private details out", () => {
    // The phone number is only in his PDF; salary and date of birth are never published.
    for (const text of [short, full]) expect(text).not.toMatch(/\+91|\b\d{10}\b|salary|2002|born/i);
  });
});
