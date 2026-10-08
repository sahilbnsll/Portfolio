import { describe, expect, it } from "vitest";
import data from "@/data/projects.json";
import { parseStory, storyKind, stripInlineMarkdown } from "./story-strip";

describe("parseStory", () => {
  it("splits Problem / Solution / Impact in order, with bold markers removed", () => {
    const parts = parseStory("**Problem:** Slow.\n**Solution:** Built **a** cache. \n**Impact:** Fast.");
    expect(parts).toEqual([
      { kind: "problem", label: "Problem", text: "Slow." },
      { kind: "solution", label: "Solution", text: "Built a cache." },
      { kind: "impact", label: "Impact", text: "Fast." },
    ]);
  });

  it("accepts the colon outside the bold and ignores text before the first label", () => {
    expect(parseStory("Intro. **Problem**: A. **Result**: B.")).toEqual([
      { kind: "problem", label: "Problem", text: "A." },
      { kind: "impact", label: "Result", text: "B." },
    ]);
  });

  it("returns one part (or none) for a short entry, so the strip can step aside", () => {
    expect(parseStory("**Solution:** Set up Jira.")).toHaveLength(1);
    expect(parseStory("Just a sentence.")).toEqual([]);
    expect(parseStory("**Problem:**   \n**Impact:** B")).toEqual([{ kind: "impact", label: "Impact", text: "B" }]);
  });

  it("keeps unknown labels as 'other'", () => {
    expect(storyKind("Notes")).toBe("other");
  });

  it("parses every real description into Problem, Solution, Impact (or a single step for a short entry)", () => {
    for (const p of data.projects) {
      const parts = parseStory(p.description);
      if (parts.length < 2) {
        expect(p.slug).toBe("bnypay-jira-service-desk");
        continue;
      }
      expect(parts.map((x) => x.kind)).toEqual(["problem", "solution", "impact"]);
      for (const part of parts) {
        expect(part.text).not.toMatch(/\*\*|\n/);
        expect(p.description.replace(/\s+/g, " ")).toContain(part.text.slice(0, 40));
      }
    }
  });
});

describe("stripInlineMarkdown", () => {
  it("unwraps emphasis, code and links but leaves arithmetic alone", () => {
    expect(stripInlineMarkdown("a *b* and _c_ with `d` and [e](http://x)")).toBe("a b and c with d and e");
    expect(stripInlineMarkdown("2 * 3 * 4")).toBe("2 * 3 * 4");
    expect(stripInlineMarkdown("snake_case_name")).toBe("snake_case_name");
  });
});
