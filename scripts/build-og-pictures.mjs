// Writes public/img/og/<slug>.jpg, the cover drawn on each case study's share card (src/lib/og.tsx),
// from the project's own image in src/data/projects.json. Cards show pictures at 16:10; a cover of
// another shape is fitted whole over a blurred, enlarged copy of itself instead of being cropped
// (a centre crop cut the start off covers with text, like "Multi-Tenant").
//
//   npm run og:pictures
//
// JPEG, because Satori (next/og) reads only JPEG and PNG. Commit what it writes.
import sharp from "sharp";
import { readFileSync, mkdirSync } from "node:fs";

const W = 720;
const H = 450;
const OUT = "public/img/og";
const { projects } = JSON.parse(readFileSync("src/data/projects.json", "utf8"));

mkdirSync(OUT, { recursive: true });
let n = 0;
for (const p of projects) {
  const slug = p.slug ?? p.href?.split("/").pop();
  if (!slug || !p.image?.startsWith("/img/")) continue;
  const src = `public${p.image}`;
  const meta = await sharp(src).metadata();
  const ratio = meta.width / meta.height;
  let img;
  if (Math.abs(ratio - W / H) < 0.04) {
    img = sharp(src).resize(W, H, { fit: "cover" });
  } else {
    const backdrop = await sharp(src).resize(W, H, { fit: "cover" }).blur(18).modulate({ brightness: 0.85 }).toBuffer();
    const front = await sharp(src).resize(W, H, { fit: "inside" }).toBuffer();
    img = sharp(backdrop).composite([{ input: front, gravity: "center" }]);
  }
  await img.flatten({ background: "#ffffff" }).jpeg({ quality: 82, mozjpeg: true }).toFile(`${OUT}/${slug}.jpg`);
  n++;
}
console.log(`og pictures: ${n} written to ${OUT}`);
