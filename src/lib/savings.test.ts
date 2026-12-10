import { describe, expect, it } from "vitest";
import { estimate, money, NAT_PER_GB } from "./savings";

const base = { bill: 10_000, computePct: 60, storagePct: 15, natGb: 0, done: {} };

describe("AWS savings estimator", () => {
  it("gives a low–high range with low never above high", () => {
    const r = estimate(base);
    expect(r.low).toBeGreaterThan(0);
    expect(r.low).toBeLessThanOrEqual(r.high);
    for (const l of r.levers) expect(l.low).toBeLessThanOrEqual(l.high);
  });

  it("applies compute levers one after another, so they never exceed compute spend", () => {
    const r = estimate({ ...base, computePct: 100, storagePct: 0 });
    const compute = r.levers.filter((l) => ["rightsizing", "commitments", "spot"].includes(l.id));
    expect(compute.reduce((s, l) => s + l.high, 0)).toBeLessThan(10_000);
    // rightsizing 10%, then 12% of the remaining 90%, then 12% of what is left
    expect(compute.find((l) => l.id === "rightsizing")!.low).toBeCloseTo(1000);
    expect(compute.find((l) => l.id === "commitments")!.low).toBeCloseTo(9000 * 0.12);
    expect(compute.find((l) => l.id === "spot")!.low).toBeCloseTo(9000 * 0.88 * 0.12);
  });

  it("prices VPC endpoints from NAT traffic exactly", () => {
    const r = estimate({ ...base, natGb: 2000 });
    const e = r.levers.find((l) => l.id === "endpoints")!;
    expect(e.low).toBeCloseTo(2000 * NAT_PER_GB);
    expect(e.high).toBe(e.low);
  });

  it("does not count what is already in place", () => {
    const all = estimate({
      ...base,
      natGb: 500,
      done: { rightsizing: true, commitments: true, spot: true, storage: true, endpoints: true, cleanup: true },
    });
    expect(all.low).toBe(0);
    expect(all.high).toBe(0);
  });

  it("survives nonsense input", () => {
    const r = estimate({ bill: -5, computePct: 400, storagePct: 90, natGb: Number.NaN, done: {} });
    expect(r.low).toBe(0);
    expect(r.high).toBe(0);
    expect(r.lowPct).toBe(0);
  });

  it("formats money for people", () => {
    expect(money(950)).toBe("$950");
    expect(money(4321)).toBe("$4,321");
    expect(money(12_340)).toBe("$12.3k");
    expect(money(250_000)).toBe("$250k");
    expect(money(1_250_000)).toBe("$1.3M");
  });
});
