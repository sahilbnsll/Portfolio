import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import imageLoader, { IMAGE_WIDTHS, optimizedImageUrl } from "./image-loader";

describe("image loader", () => {
  it("serves the pre-built copy at the next width up", () => {
    expect(imageLoader({ src: "/img/project-lumacv.jpg", width: 600 })).toBe("/img-opt/project-lumacv.jpg-640.webp");
    expect(optimizedImageUrl("/img/sahil1.jpeg", 48)).toBe("/img-opt/sahil1.jpeg-64.webp");
    expect(optimizedImageUrl("/img/sahil1.jpeg", 3840)).toBe("/img-opt/sahil1.jpeg-1920.webp");
  });

  it("leaves SVGs, share cards and remote pictures as they are", () => {
    expect(optimizedImageUrl("/img/zustand.svg", 640)).toBe("/img/zustand.svg");
    expect(optimizedImageUrl("/img/og/home.png", 640)).toBe("/img/og/home.png");
    expect(optimizedImageUrl("https://cdn.simpleicons.org/aws", 64)).toBe("https://cdn.simpleicons.org/aws");
  });

  it("asks only for widths the build script writes", () => {
    const script = readFileSync("scripts/optimize-images.mjs", "utf8");
    const widths = script.match(/export const WIDTHS = \[([^\]]+)\]/)?.[1].split(",").map(Number);
    expect(widths).toEqual([...IMAGE_WIDTHS]);
  });
});
