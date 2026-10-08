import { describe, expect, it } from "vitest";
import data from "@/data/projects.json";
import { parseDecisionTitle } from "./decision-parse";

const titles = (data.projects as { detail?: { decisions?: { title: string }[] } }[]).flatMap((p) => p.detail?.decisions?.map((d) => d.title) ?? []);

describe("parseDecisionTitle", () => {
  it("reads every decision title in projects.json, using only its own words", () => {
    expect(titles.length).toBeGreaterThan(20);
    for (const t of titles) {
      const d = parseDecisionTitle(t);
      const words =
        d.kind === "over" ? [d.chosen, ...d.rejected] : d.kind === "versus" ? d.options : d.kind === "split" ? d.pairs.flatMap((p) => [p.choice, p.use]) : [d.title];
      for (const w of words) {
        expect(w.length).toBeGreaterThan(0);
        expect(t).toContain(w);
      }
    }
  });

  it("X over Y, with two rejected options when Y says A or B", () => {
    expect(parseDecisionTitle("EC2 over managed SFTP")).toEqual({ kind: "over", chosen: "EC2", rejected: ["managed SFTP"] });
    expect(parseDecisionTitle("chroot over containerization")).toEqual({ kind: "over", chosen: "chroot", rejected: ["containerization"] });
    expect(parseDecisionTitle("Native Typst over LaTeX or HTML-to-PDF")).toEqual({ kind: "over", chosen: "Native Typst", rejected: ["LaTeX", "HTML-to-PDF"] });
    expect(parseDecisionTitle("Prometheus + Grafana over CloudWatch alone")).toEqual({ kind: "over", chosen: "Prometheus + Grafana", rejected: ["CloudWatch alone"] });
  });

  it("X, not Y and X instead of Y", () => {
    expect(parseDecisionTitle("BYOK plus system fallback, not a single provider")).toEqual({ kind: "over", chosen: "BYOK plus system fallback", rejected: ["a single provider"] });
    expect(parseDecisionTitle("npm publishing via GitHub Actions OIDC, not a stored token")).toEqual({
      kind: "over",
      chosen: "npm publishing via GitHub Actions OIDC",
      rejected: ["a stored token"],
    });
    expect(parseDecisionTitle("Two independent axes instead of one A/B/C/D tier")).toEqual({ kind: "over", chosen: "Two independent axes", rejected: ["one A/B/C/D tier"] });
  });

  it("X vs Y names no winner", () => {
    expect(parseDecisionTitle("Kafka vs. SQS")).toEqual({ kind: "versus", options: ["Kafka", "SQS"] });
    expect(parseDecisionTitle("Monorepo versus polyrepo")).toEqual({ kind: "versus", options: ["Monorepo", "polyrepo"] });
  });

  it("X for A, Y for B is a split choice", () => {
    expect(parseDecisionTitle("Sling for MySQL, DLT for MongoDB")).toEqual({
      kind: "split",
      pairs: [
        { choice: "Sling", use: "MySQL" },
        { choice: "DLT", use: "MongoDB" },
      ],
    });
  });

  it("anything else stays a plain title, and 'over' inside a word is not a comparison", () => {
    for (const t of ["Discord as control plane", "Server-side fact validation as a non-negotiable invariant", "localStorage for persistence", "Takeover runbook", "Tiered alerting"])
      expect(parseDecisionTitle(t)).toEqual({ kind: "plain", title: t });
    expect(parseDecisionTitle("  ")).toEqual({ kind: "plain", title: "" });
    expect(parseDecisionTitle("over there")).toEqual({ kind: "plain", title: "over there" });
  });
});
