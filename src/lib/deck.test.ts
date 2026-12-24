import { describe, expect, it } from "vitest";
import { PHOTOS } from "@/data/photos";
import { VISIBLE_BEHIND, deckPose, flyTarget, isThrow, pad2, tiltFor, wrap } from "./deck";

describe("deck", () => {
  it("wraps indexes both ways and survives an empty deck", () => {
    expect(wrap(8, 8)).toBe(0);
    expect(wrap(-1, 8)).toBe(7);
    expect(wrap(-9, 8)).toBe(7);
    expect(wrap(3, 0)).toBe(0);
  });

  it("poses the pile: the top card is flat, cards behind shrink, tilt and fade out", () => {
    const top = deckPose(0, 5);
    expect(top).toMatchObject({ y: 0, scale: 1, rotate: 0, opacity: 1, shade: 0 });
    const second = deckPose(1, 5);
    expect(second.rotate).toBe(5);
    expect(second.scale).toBeLessThan(1);
    expect(second.y).toBeLessThan(0);
    expect(deckPose(VISIBLE_BEHIND + 1, 5).opacity).toBe(0);
    // Past the visible depth the pose stops moving, so a card returning to the bottom does not fly in from nowhere.
    expect(deckPose(VISIBLE_BEHIND + 4, 5).y).toBe(deckPose(VISIBLE_BEHIND, 5).y);
  });

  it("does not tilt under reduced motion", () => {
    expect(deckPose(2, 6, true).rotate).toBe(0);
  });

  it("gives every card a stable tilt within the limit", () => {
    for (let i = 0; i < 50; i++) {
      const t = tiltFor(i, 6);
      expect(Math.abs(t)).toBeLessThanOrEqual(6);
      expect(tiltFor(i, 6)).toBe(t);
    }
    expect(new Set(Array.from({ length: 8 }, (_, i) => tiltFor(i, 6).toFixed(3))).size).toBeGreaterThan(4);
  });

  it("tells a throw from a nudge", () => {
    const w = 200;
    expect(isThrow(80, 0, 0, 0, w)).toBe(true); // dragged far
    expect(isThrow(0, -80, 0, 0, w)).toBe(true); // any direction counts
    expect(isThrow(10, 4, 0.1, 0, w)).toBe(false); // barely moved
    expect(isThrow(40, 0, 0.9, 0, w)).toBe(true); // short but quick
    expect(isThrow(8, 0, 2, 0, w)).toBe(false); // a flick of the finger that went nowhere
  });

  it("flies on in the direction of release, and rightwards for a button press", () => {
    const left = flyTarget(-60, 0, 200);
    expect(left.x).toBeLessThan(-200);
    const button = flyTarget(0, 0, 200);
    expect(button.x).toBeGreaterThanOrEqual(260);
    const up = flyTarget(0, -90, 200);
    expect(Math.abs(up.x)).toBeLessThan(1);
    expect(up.y).toBeLessThan(-200);
  });

  it("pads the counter", () => {
    expect(pad2(1)).toBe("01");
    expect(pad2(12)).toBe("12");
  });
});

describe("the photos in the pile", () => {
  it("has a title and a real description for every photo", () => {
    expect(PHOTOS.length).toBeGreaterThanOrEqual(5);
    for (const p of PHOTOS) {
      expect(p.src).toMatch(/^\/img\/sahil\d+\.jpeg$/);
      expect(p.title.length).toBeGreaterThan(2);
      expect(p.title.length).toBeLessThanOrEqual(16); // it has to fit on the print's caption
      expect(p.alt.length).toBeGreaterThan(20);
    }
    expect(new Set(PHOTOS.map((p) => p.src)).size).toBe(PHOTOS.length);
  });
});
