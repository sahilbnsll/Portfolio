import { describe, expect, it } from "vitest";
import {
  COMMIT,
  emptyLines,
  estimate,
  EXAMPLES,
  HOURS,
  LINES,
  money,
  PRICE,
  range,
  REGIONS,
  totalOf,
  year,
  type LeverId,
  type SavingsInput,
} from "./savings";
import { PLAYBOOK } from "./savings-playbook";
import { decodePlan, encodePlan, examplePlan, readPlan, toCsv, toMarkdown, toNote } from "./savings-report";
import { CONTACT_MESSAGE_MAX } from "./schemas";

const base: SavingsInput = { lines: EXAMPLES[0].lines, setup: EXAMPLES[0].setup };
const lever = (i: SavingsInput, id: LeverId) => estimate(i).levers.find((l) => l.id === id)!;
const only = (lines: SavingsInput["lines"], more: Partial<SavingsInput> = {}): SavingsInput => ({
  lines,
  setup: { nonProd: 0, flex: 0, steady: 0 },
  ...more,
});
const skipAllBut = (...keep: LeverId[]) =>
  Object.fromEntries(
    (Object.keys(PLAYBOOK) as LeverId[]).filter((id) => !keep.includes(id)).map((id) => [id, "skip" as const]),
  );

describe("AWS savings estimator", () => {
  it("gives a low–high range with low never above high", () => {
    for (const ex of EXAMPLES) {
      const r = estimate(ex);
      expect(r.bill).toBe(totalOf(ex.lines));
      expect(r.low).toBeGreaterThan(0);
      expect(r.low).toBeLessThan(r.high);
      expect(r.high).toBeLessThan(r.bill);
      for (const l of r.levers) expect(l.low).toBeLessThanOrEqual(l.high);
    }
  });

  it("applies steps to what the ones before them left", () => {
    // 2% of EC2 goes in the clean-up, then 10% of the remaining 98%
    const i = only({ ec2: 10_000 }, { status: skipAllBut("cleanup", "rightsizing") });
    expect(lever(i, "cleanup").low).toBeCloseTo(200);
    expect(lever(i, "rightsizing").low).toBeCloseTo(980);
    expect(lever(i, "rightsizing").high).toBeCloseTo(9500 * 0.2);
  });

  it("never takes more from a line than it costs, however extreme the setup", () => {
    for (const { id } of LINES) {
      const r = estimate({
        lines: { [id]: 1000 },
        setup: { nonProd: 100, flex: 100, steady: 100 },
        counts: { gp2Gb: 1e9, unattachedGb: 1e9, idleIps: 1e6, natS3Gb: 1e9, eksExtended: 1e4 },
      });
      expect(r.high).toBeLessThanOrEqual(1000);
      expect(r.low).toBeLessThanOrEqual(r.high);
    }
  });

  it("splits compute between Spot and commitments without counting it twice", () => {
    const i: SavingsInput = {
      lines: { ec2: 10_000 },
      setup: { nonProd: 0, flex: 40, steady: 100 },
      status: skipAllBut("spot", "commitments"),
    };
    expect(lever(i, "spot").high).toBeCloseTo(10_000 * 0.4 * 0.7);
    // steady is cut to the 60% that isn't interruptible
    expect(lever(i, "commitments").high).toBeCloseTo(10_000 * 0.6 * 0.9 * REGIONS["us-east-1"].commit.ec2);
  });

  it("prices counted things exactly", () => {
    const i: SavingsInput = {
      ...base,
      lines: { ...emptyLines(), nat: 500, ebs: 900, other: 1000 },
      counts: { natS3Gb: 2000, gp2Gb: 5000, eksExtended: 1 },
    };
    for (const [id, usd] of [
      ["endpoints", 2000 * REGIONS["us-east-1"].natGb],
      ["gp3", 5000 * 0.02],
      ["extended", 0.5 * HOURS],
    ] as const) {
      expect(lever(i, id).low).toBeCloseTo(usd);
      expect(lever(i, id).high).toBeCloseTo(usd);
      expect(lever(i, id).basis).toBe("measured");
    }
  });

  it("treats a count of none as none, not as unknown", () => {
    const lines = { ebs: 1000 };
    expect(lever(only(lines), "gp3").high).toBeGreaterThan(0);
    expect(lever(only(lines, { counts: { gp2Gb: 0 } }), "gp3").high).toBe(0);
  });

  it("says when a count is more than its line of the bill", () => {
    const l = lever(only({ nat: 10 }, { counts: { natS3Gb: 100_000 } }), "endpoints");
    expect(l.high).toBe(10);
    expect(l.capped).toBe(true);
  });

  it("does not move what is on Graviton or Spot already", () => {
    const lines = { ec2: 1000 };
    const setup = { nonProd: 0, flex: 20, steady: 0 };
    expect(lever({ lines, setup, facts: { arm: { ec2: 1 } } }, "graviton").high).toBe(0);
    expect(lever({ lines, setup, facts: { spot: 0.5 } }, "spot").high).toBe(0);
  });

  it("does not count what is already in place, and keeps count of what is done", () => {
    const none = estimate({ ...base, status: skipAllBut() });
    expect(none.high).toBe(0);
    const some = estimate({ ...base, status: { gp3: "done" } });
    expect(some.high).toBeCloseTo(estimate(base).high);
    expect(some.doneHigh).toBeCloseTo(lever(base, "gp3").high);
  });

  it("survives nonsense input", () => {
    const r = estimate({
      lines: { ec2: -5, s3: Number.NaN },
      setup: { nonProd: 400, flex: -1, steady: Infinity },
      counts: { gp2Gb: -4 },
    });
    expect(r.bill).toBe(0);
    expect(r.high).toBe(0);
    expect(r.lowPct).toBe(0);
  });

  it("starts each step's saving in the month it can be finished", () => {
    const e = estimate(base);
    const y = year(e);
    expect(y).toHaveLength(12);
    expect(y[0].saved).toBe(0);
    for (let i = 1; i < 12; i++) expect(y[i].saved).toBeGreaterThanOrEqual(y[i - 1].saved);
    expect(y[11].saved).toBeCloseTo((e.low + e.high) / 2);
    expect(year(estimate({ ...base, status: { gp3: "done" } }))[0].saved).toBeGreaterThan(0);
  });

  it("formats money for people", () => {
    expect(money(950)).toBe("$950");
    expect(money(4321)).toBe("$4,321");
    expect(money(12_340)).toBe("$12.3k");
    expect(money(10_000)).toBe("$10k");
    expect(money(250_000)).toBe("$250k");
    expect(money(999_900)).toBe("$1M");
    expect(money(1_250_000)).toBe("$1.3M");
    expect(range(10, 10.2)).toBe("$10");
    expect(range(10, 20)).toBe("$10–$20");
  });
});

describe("saving, sharing and exporting a plan", () => {
  it("survives a trip through a share link", () => {
    const p = {
      ...examplePlan("k8s"),
      status: { gp3: "done" as const },
      facts: { spot: 0.1, arm: { ec2: 0.25 } },
      source: "Übersicht",
    };
    expect(decodePlan(encodePlan(p))).toEqual(p);
    expect(encodePlan(p)).toMatch(/^[\w-]+$/);
  });

  it("rejects broken links and drops anything it doesn't know", () => {
    expect(decodePlan("not a plan")).toBeNull();
    expect(readPlan({ lines: { ec2: "9" } })).toBeNull();
    const p = readPlan({
      lines: { ec2: 5, evil: 1 },
      status: { gp3: "maybe", nope: "done" },
      setup: { flex: 90, steady: 90 },
      source: "<b>x</b>",
    })!;
    expect(p.lines).not.toHaveProperty("evil");
    expect(p.status).toEqual({});
    expect(p.setup.steady).toBe(10);
    expect(p.source).toBe("bxb");
  });

  it("writes a checklist, a spreadsheet and a letter that fits the contact form", () => {
    const e = estimate({ ...base, status: { gp3: "done", s3: "skip" } });
    const md = toMarkdown(e, "Example", "https://example.com");
    expect(md).toContain("- [x] **Move gp2 volumes to gp3**");
    expect(md).not.toContain("Tier cold S3 data");
    const csv = toCsv(e).split("\r\n");
    expect(csv).toHaveLength(e.levers.length + 1);
    expect(csv.find((l) => l.startsWith('"Tier cold'))).toContain('"Already in place"');
    expect(toNote(e).length).toBeLessThan(CONTACT_MESSAGE_MAX);
  });
});
