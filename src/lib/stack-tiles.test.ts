import { describe, expect, it } from "vitest";
import data from "@/data/projects.json";
import { resolveStackIcon, splitStackItem, stackInitials, toStackItems } from "./stack-tiles";

describe("splitStackItem", () => {
  it("leaves a short entry whole", () => {
    expect(splitStackItem("Python 3.11+")).toEqual({ name: "Python 3.11+", note: null });
    expect(splitStackItem("AWS EC2 + Docker")).toEqual({ name: "AWS EC2 + Docker", note: null });
  });

  it("splits at the first separator and keeps the connecting word in the note", () => {
    expect(splitStackItem("Zustand for persistent client state")).toEqual({ name: "Zustand", note: "for persistent client state" });
    expect(splitStackItem("Two-axis task sizing: Scope (S0-S3) x Risk (R0-R3)")).toEqual({
      name: "Two-axis task sizing",
      note: "Scope (S0-S3) x Risk (R0-R3)",
    });
    expect(splitStackItem("Upstash Redis rate limiting, bypassed for BYOK callers")).toEqual({
      name: "Upstash Redis rate limiting",
      note: "bypassed for BYOK callers",
    });
  });

  it("drops brackets that wrap the whole note, but not partial ones", () => {
    expect(splitStackItem("Vanilla JavaScript (ES2022)")).toEqual({ name: "Vanilla JavaScript", note: "ES2022" });
    expect(splitStackItem("Suite (a, b) gates releases").note).toBe("(a, b) gates releases");
  });
});

describe("resolveStackIcon", () => {
  it("uses getToolIcon for an exact name", () => {
    expect(resolveStackIcon("Docker")?.name).toBe("Docker");
    expect(resolveStackIcon("GitHub Actions")?.name).toBe("GitHub Actions");
  });

  it("matches a tool the entry starts with, at a word boundary, preferring the longest", () => {
    expect(resolveStackIcon("Python 3.11+")?.name).toBe("Python");
    expect(resolveStackIcon("Jira (board)")?.name).toBe("Jira");
    expect(resolveStackIcon("AWS CloudWatch alarms")?.name).toBe("AWS CloudWatch");
    expect(resolveStackIcon("CloudFormation")?.name).toBe("AWS CloudFormation");
    expect(resolveStackIcon("Discord API")?.name).toBe("Discord");
  });

  it("never matches inside a word or later in the entry", () => {
    expect(resolveStackIcon("GitLab")).toBeNull();
    expect(resolveStackIcon("Multi-provider LLM orchestration (OpenRouter)")).toBeNull();
    expect(resolveStackIcon("DevOps")).toBeNull();
  });
});

describe("stackInitials", () => {
  it("skips counts and versions", () => {
    expect(stackInitials("9 skills")).toBe("SK");
    expect(stackInitials("Next.js 14 App Router")).toBe("NA");
    expect(stackInitials("Headless Web Automation")).toBe("HW");
    expect(stackInitials("42")).toBe("42");
  });
});

describe("toStackItems over the real data", () => {
  it("names every entry with text from the entry itself", () => {
    for (const p of data.projects) {
      const lists = [p.tags, (p.detail as { stackHighlights?: string[] } | undefined)?.stackHighlights ?? []];
      for (const list of lists) {
        for (const t of toStackItems(list)) {
          expect(t.source).toContain(t.name);
          if (t.note) expect(t.source).toContain(t.note.replace(/^(with|for|via) /, ""));
          expect(t.initials).toMatch(/^[A-Z0-9?]{1,2}$/);
        }
      }
    }
  });

  it("drops empty entries", () => {
    expect(toStackItems(["", "  ", "AWS"]).map((t) => t.name)).toEqual(["AWS"]);
  });
});
