import { describe, expect, it } from "vitest";
import { allIncidents, isList, item, parseReport, REPORT_001, severityRank } from "./incidents";

describe("incident report parsing", () => {
  it("reads the title, the facts and the sections of report #001", () => {
    expect(REPORT_001.title).toBe("INCIDENT REPORT #001 — API Latency Spike");
    expect(REPORT_001.meta.map((m) => m.label)).toEqual(["Severity", "Duration", "Detected"]);
    expect(REPORT_001.sections.map((s) => s.heading)).toEqual(["What Broke", "Root Cause", "Fix Applied", "Result", "Prevention"]);
    expect(REPORT_001.sections.find((s) => s.heading === "Fix Applied")!.lines).toHaveLength(4);
  });

  it("keeps a colon inside a value", () => {
    const r = parseReport(["T", "Detected:    alert: p99 > 500ms", "## A", "x"]);
    expect(r.meta).toEqual([{ label: "Detected", value: "alert: p99 > 500ms" }]);
  });

  it("knows a list when it sees one", () => {
    expect(isList(["1. a", "2. b"])).toBe(true);
    expect(isList(["- a", "- b"])).toBe(true);
    expect(isList(["plain", "- b"])).toBe(false);
    expect(item("2. Added PgBouncer")).toBe("Added PgBouncer");
  });
});

describe("incidents from the case studies", () => {
  it("collects every incident, most severe first, each with its case study", () => {
    const list = allIncidents();
    expect(list.length).toBeGreaterThan(20);
    const ranks = list.map((i) => severityRank(i.severity));
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
    for (const i of list) expect(i.slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("files Medium with P2 and Low with P3", () => {
    expect(severityRank("Medium")).toBe(severityRank("P2"));
    expect(severityRank("Low")).toBe(severityRank("P3"));
    expect(severityRank("P1")).toBeLessThan(severityRank("P2"));
  });
});
