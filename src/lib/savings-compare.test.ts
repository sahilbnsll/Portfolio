import { describe, expect, it } from "vitest";
import { compare, keepBefore } from "./savings-compare";
import { emptyLines, estimate, REGIONS } from "./savings";
import { decodePlan, encodePlan, examplePlan } from "./savings-report";
import { parseBill } from "./savings-import";

const lines = { ...emptyLines(), ec2: 1000, ebs: 500, s3: 200, nat: 300, logs: 100 };

describe("comparing two bills", () => {
  const e = estimate({ lines, status: { gp3: "done", endpoints: "done", logs: "skip" } });
  const before = keepBefore(lines, "October 2026", e);

  it("keeps only what was finished", () => {
    expect(Object.keys(before.done).sort()).toEqual(["endpoints", "gp3"]);
  });

  it("holds finished steps against the lines they touch, and nothing else", () => {
    const c = compare(before, { ...lines, ebs: 440, nat: 200, ec2: 1300, s3: 205 });
    expect(c.done).toMatchObject({ saved: 160, lines: ["EBS volumes and snapshots", "NAT gateways"] });
    expect(c.crept.map((r) => r.id)).toEqual(["ec2"]);
    expect(c.diff).toBe(145);
  });

  it("admits it when a finished step's line went up", () => {
    expect(compare(before, { ...lines, nat: 400 }).done!.saved).toBe(-100);
  });

  it("has nothing to say about steps when none were finished", () => {
    expect(compare(keepBefore(lines, "x", estimate({ lines })), lines).done).toBeNull();
  });

  it("travels in a share link", () => {
    const plan = { ...examplePlan("saas"), region: "ap-south-1" as const, before };
    expect(decodePlan(encodePlan(plan))).toMatchObject({ region: "ap-south-1", before: { source: "October 2026", done: before.done, lines } });
    expect(decodePlan(encodePlan({ ...plan, region: "mars-1" as never }))!.region).toBeUndefined();
  });
});

describe("regions", () => {
  it("uses each region's own prices", () => {
    const save = (region: keyof typeof REGIONS) => estimate({ lines, region, counts: { gp2Gb: 1000 } }).levers.find((l) => l.id === "gp3")!.low;
    expect(save("us-east-1")).toBeCloseTo(20);
    expect(save("ap-south-1")).toBeCloseTo(22.8);
    expect(save("eu-west-1")).toBeCloseTo(22);
  });

  it("knows Graviton is far cheaper in Mumbai", () => {
    const graviton = (region: keyof typeof REGIONS) => estimate({ lines, region }).levers.find((l) => l.id === "graviton")!.high;
    expect(graviton("ap-south-1")).toBeGreaterThan(2 * graviton("us-east-1"));
    expect(estimate({ lines, region: "ap-south-1" }).levers.find((l) => l.id === "graviton")!.assumption).toContain("42–45%");
  });

  const bill = (prefix: string) =>
    parseBill(
      JSON.stringify({
        ResultsByTime: [
          { TimePeriod: { Start: "2026-11-01" }, Groups: [{ Keys: ["Amazon Elastic Compute Cloud - Compute", `${prefix}BoxUsage:m7i.large`], Metrics: { UnblendedCost: { Amount: "500" } } }] },
        ],
      }),
      new Date(2026, 11, 24),
    );
  it("finds the region in a bill", () => {
    const region = (p: string) => {
      const r = bill(p);
      return r.ok ? [r.bill.region, r.bill.notes.length] : null;
    };
    expect(region("APS3-")).toEqual(["ap-south-1", 0]);
    expect(region("EU-")).toEqual(["eu-west-1", 0]);
    expect(region("")).toEqual(["us-east-1", 0]);
    expect(region("EUC1-")).toEqual([undefined, 1]);
  });
});
