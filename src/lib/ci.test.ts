import { describe, expect, it } from "vitest";
import { formatDuration, summarize } from "@/components/ui/deployment-pipeline";
import { toStages } from "./ci";

const step = (name: string, conclusion: string | null, status = "completed") => ({ name, status, conclusion, started_at: "2026-12-23T13:26:27Z", completed_at: status === "completed" ? "2026-12-23T13:27:41Z" : null });

describe("CI run", () => {
  it("shows the steps that matter, in the order a change passes them", () => {
    const stages = toStages([
      { name: "Build", status: "completed", conclusion: "failure", started_at: null, steps: [step("Run npm ci", "success"), step("Run npm run build", "success"), step("End-to-end, accessibility and screenshots", "failure"), step("Speed budget", "skipped")] },
      { name: "Lint", status: "in_progress", conclusion: null, started_at: null, steps: [step("Run npm run lint", "success"), step("Run npm run typecheck", null, "in_progress"), step("Run npm test", null, "queued")] },
    ]);
    expect(stages.map((s) => [s.name, s.status])).toEqual([
      ["Lint", "passed"],
      ["Types", "running"],
      ["Unit tests", "queued"],
      ["Production build", "passed"],
      ["End-to-end tests", "failed"],
      ["Speed budget", "skipped"],
    ]);
    expect(stages[0].durationMs).toBe(74_000);
    expect(stages[1].durationMs).toBeUndefined();
    expect(summarize(stages)).toBe("Stopped at End-to-end tests: failed.");
  });

  it("writes durations plainly", () => {
    expect([400, 8400, 60_000, 74_000].map(formatDuration)).toEqual(["400ms", "8s", "1m", "1m 14s"]);
  });
});
