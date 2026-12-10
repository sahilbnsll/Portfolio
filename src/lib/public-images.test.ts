import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

// Anything in public/ can be downloaded as is. Phone photos carry EXIF: the phone model and the GPS
// position where the picture was taken. Strip it before adding a photo (the pixels don't change):
// drop the JPEG's APP1 segment, or re-save with any tool that removes metadata.
function images(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return images(p);
    return /\.(jpe?g|png|webp|avif|tiff?)$/i.test(f) ? [p] : [];
  });
}

/** True when the EXIF block has a GPS directory (tag 0x8825 in IFD0). */
function hasGps(exif: Buffer): boolean {
  const start = exif.indexOf("Exif\0\0");
  const t = start >= 0 ? exif.subarray(start + 6) : exif;
  if (t.length < 8) return false;
  const le = t.toString("latin1", 0, 2) === "II";
  const u16 = (i: number) => (le ? t.readUInt16LE(i) : t.readUInt16BE(i));
  const u32 = (i: number) => (le ? t.readUInt32LE(i) : t.readUInt32BE(i));
  const ifd0 = u32(4);
  if (ifd0 + 2 > t.length) return false;
  for (let i = 0; i < u16(ifd0); i++) if (u16(ifd0 + 2 + i * 12) === 0x8825) return true;
  return false;
}

describe("public images", () => {
  sharp.cache(false);
  const files = images("public");

  it("finds the images", () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it("carry no GPS position or camera details", async () => {
    const leaks: string[] = [];
    for (const f of files) {
      const { exif } = await sharp(readFileSync(f)).metadata();
      if (exif && (hasGps(exif) || /Apple|samsung|Google Pixel|OnePlus|Xiaomi|motorola/.test(exif.toString("latin1")))) leaks.push(f);
    }
    expect(leaks).toEqual([]);
  }, 60_000);
});
