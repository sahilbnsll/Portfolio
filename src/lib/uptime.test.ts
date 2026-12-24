import { describe, expect, it } from "vitest";
import { allowed, chain, MONTH_S, needs, PERIODS, readTarget, spell } from "./uptime";

const year = PERIODS[4].seconds;

describe("downtime calculator", () => {
  it("matches the well-known table", () => {
    expect(spell(allowed(99.9, MONTH_S))).toBe("43 min 12 s");
    expect(spell(allowed(99.99, MONTH_S))).toBe("4 min 19 s");
    expect(spell(allowed(99.9, year))).toBe("8 h 46 min");
    expect(spell(allowed(99, year))).toBe("3 d 16 h");
    expect(spell(allowed(99.999, year))).toBe("5 min 15 s");
    expect(spell(allowed(99.999, 86_400))).toBe("864 ms");
  });

  it("never writes 60 of a unit", () => {
    expect(spell(3599.6)).toBe("1 h");
    expect(spell(7199)).toBe("2 h");
    expect(spell(59.7)).toBe("1 min");
    expect(spell(60)).toBe("1 min");
  });

  it("multiplies promises along a chain", () => {
    expect(chain(99.9, 1)).toBeCloseTo(99.9);
    expect(chain(99.9, 3)).toBeCloseTo(99.7003, 4);
  });

  it("reads what people type", () => {
    expect(readTarget("99,95 %")).toBe(99.95);
    expect(readTarget("100")).toBeNull();
    expect(readTarget("")).toBeNull();
    expect(readTarget("abc")).toBeNull();
  });

  it("asks more of a system as the promise grows", () => {
    expect(new Set([99, 99.9, 99.95, 99.99, 99.999].map((t) => needs(t).title)).size).toBe(5);
  });
});
