import { describe, expect, it } from "vitest";
import { EVENTS } from "./count";
import { beaten, change, trends, USAGE } from "./usage";

const today = Date.parse("2026-12-24T09:00:00Z");

describe("the desk's numbers", () => {
  it("splits this period from the one before", () => {
    const t = trends(
      [
        { day: "2026-12-24", event: "share", n: 2 },
        { day: "2026-12-18", event: "share", n: 1 },
        { day: "2026-12-17", event: "share", n: 5 },
        { day: "2026-12-10", event: "share", n: 9 },
        { day: "2026-12-25", event: "booking", n: 1 },
        { day: "nonsense", event: "share", n: 9 },
      ],
      7,
      today,
    );
    expect(t.share).toEqual({ now: 3, before: 5, days: [1, 0, 0, 0, 0, 0, 2] });
    expect(t.booking.days.at(-1)).toBe(1);
  });

  it("says how it changed", () => {
    expect([change(6, 5), change(4, 5), change(5, 5), change(3, 0), change(0, 0), change(0, 4)]).toEqual(["+20%", "−20%", "same", "new", "", "−100%"]);
  });

  it("names every event once, apart from the ranks", () => {
    const named = USAGE.flatMap((g) => g.events.map(([e]) => e));
    expect(named.slice().sort()).toEqual(EVENTS.filter((e) => !e.startsWith("oncall-rank-")).sort());
  });

  it("ranks an on-call player only among ten or more", () => {
    const of = (S: number, B: number, D: number) => ({ "oncall-rank-S": S, "oncall-rank-B": B, "oncall-rank-D": D });
    expect(beaten(of(1, 2, 3), "S")).toBeNull();
    expect(beaten(of(5, 10, 5), "S")).toEqual({ pct: 75, players: 20 });
    expect(beaten(of(5, 10, 5), "D")).toEqual({ pct: 0, players: 20 });
    expect(beaten(of(50, 10, 5), "Z")).toBeNull();
  });
});
