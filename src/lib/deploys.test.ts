import { describe, expect, it } from "vitest";
import { medianBuild, toDeploy } from "./deploys";

describe("deploys from the Vercel API", () => {
  it("reads a finished deploy", () => {
    const d = toDeploy({
      readyState: "READY",
      createdAt: 1000,
      buildingAt: 2000,
      ready: 108_000,
      meta: { githubCommitSha: "a75403e1", githubCommitMessage: "Merge pull request #4\n\nlong body" },
    });
    expect(d).toEqual({ state: "ready", createdAt: 1000, buildSeconds: 106, sha: "a75403e1", message: "Merge pull request #4" });
  });

  it("gives failed and unknown deploys no build time", () => {
    expect(toDeploy({ state: "ERROR", buildingAt: 1, ready: 5000 }).buildSeconds).toBeNull();
    expect(toDeploy({}).state).toBe("queued");
    expect(toDeploy({ readyState: "BLOCKED", ready: 9 }).state).toBe("blocked");
  });

  it("takes the median of finished builds only", () => {
    const mk = (s: number | null) => ({ state: "ready" as const, createdAt: 0, buildSeconds: s, sha: null, message: null });
    expect(medianBuild([mk(100), mk(150), mk(110)])).toBe(110);
    expect(medianBuild([mk(100), mk(120)])).toBe(110);
    expect(medianBuild([mk(null)])).toBeNull();
  });
});
