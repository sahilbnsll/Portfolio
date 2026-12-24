import { describe, expect, it } from "vitest";
import { MAX_CONNECTIONS, MIN_PODS, rollBack, setFlood, setZone, settled, ship, start, step, type Sim } from "./breakit";

const run = (s: Sim, seconds: number) => {
  let worst = 0;
  for (let i = 0; i < seconds / 5; i++) {
    s = step(s);
    worst = Math.max(worst, s.now.errors);
  }
  return { s, worst };
};

describe("break the system", () => {
  it("stays healthy when nobody touches it", () => {
    const { s, worst } = run(start(), 600);
    expect(worst).toBe(0);
    expect(settled(s)).toBe(true);
    expect(s.lost).toBe(0);
  });

  it("losing the zone without the database is a blip", () => {
    const { s, worst } = run(setZone(start(), "b", false), 300);
    expect(worst).toBeGreaterThan(0.2);
    expect(s.now.errors).toBe(0);
    expect(s.pods).toEqual({ a: MIN_PODS, b: 0 });
    expect(s.lost).toBeLessThan(20);
  });

  it("losing the database's zone needs the standby", () => {
    const covered = run(setZone(start(), "a", false), 300).s;
    expect(covered.db).toMatchObject({ zone: "b", up: true });
    expect(covered.now.errors).toBe(0);
    expect(covered.waiting).toBe(0);
    const alone = run(setZone(start({ standby: false }), "a", false), 600).s;
    expect(alone.db.up).toBe(false);
    expect(alone.now.errors).toBeGreaterThan(0.5);
    expect(run(setZone(alone, "a", true), 300).s.now.errors).toBe(0);
    expect(alone.lost).toBeGreaterThan(covered.lost * 3);
  });

  it("the queue keeps orders that would have failed", () => {
    const bare = run(setZone(start({ queue: false }), "a", false), 60).s;
    const queued = run(setZone(start(), "a", false), 60).s;
    expect(queued.waiting).toBeGreaterThan(0);
    expect(queued.lost).toBeLessThan(bare.lost);
  });

  it("a flood needs autoscaling, and autoscaling needs the pooler", () => {
    expect(run(setFlood(start(), true), 400).s.now.errors).toBe(0);
    expect(run(setFlood(start({ autoscale: false }), true), 400).s.now.errors).toBeGreaterThan(0.5);
    const taxed = run(setFlood(start({ pooler: false }), true), 400).s;
    expect(taxed.now.dbFull).toBe(true);
    expect(taxed.now.connections).toBe(MAX_CONNECTIONS);
    expect(taxed.now.errors).toBeGreaterThan(0.05);
    const after = run(setFlood(run(setFlood(start(), true), 400).s, false), 900).s;
    expect(after.pods.a + after.pods.b).toBe(MIN_PODS);
  });

  it("a canary catches a bad version; without one, somebody has to", () => {
    const caught = run(ship(start(), "bad"), 120);
    expect(caught.s.deploy!.phase).toBe("stopped");
    expect(caught.worst).toBeLessThan(0.05);
    const loose = run(ship(start({ canary: false }), "bad"), 120);
    expect(loose.s.deploy!.phase).toBe("live");
    expect(loose.s.now.errors).toBeCloseTo(0.35);
    expect(run(rollBack(loose.s), 5).s.now.errors).toBe(0);
    expect(run(ship(start(), "good"), 120).s).toMatchObject({ deploy: { phase: "live" }, lost: 0 });
  });

  it("everything down is everything down, and it can come back", () => {
    let s = run(setZone(setZone(start(), "a", false), "b", false), 60).s;
    expect(s.now.errors).toBe(1);
    s = run(setZone(setZone(s, "a", true), "b", true), 400).s;
    expect(s.now.errors).toBe(0);
  });
});
