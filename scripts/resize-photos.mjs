// Shrinks the hero photos (public/img/sahil1-8.jpeg) to a 1600 px long edge, JPEG q0.82,
// in place. They are shown at most ~240 CSS px wide (720 px on 3x screens), and next/image
// makes the actual variants; smaller sources mean faster cold optimiser runs and a lighter
// repo. Chromium decodes (applying EXIF orientation) and encodes, so no image library is
// needed. Files already within the limit are left alone. Originals: git history (46f6dc6).
//   node scripts/resize-photos.mjs
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";

const MAX = 1600;
const QUALITY = 0.82;

const browser = await chromium.launch();
const page = await browser.newPage();
for (let i = 1; i <= 8; i++) {
  const file = `public/img/sahil${i}.jpeg`;
  const input = readFileSync(file);
  const out = await page.evaluate(
    async ({ b64, max, quality }) => {
      const img = new Image();
      img.src = "data:image/jpeg;base64," + b64;
      await img.decode();
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      if (scale === 1) return null;
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      const ctx = c.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, c.width, c.height);
      return { w: c.width, h: c.height, data: c.toDataURL("image/jpeg", quality).split(",")[1] };
    },
    { b64: input.toString("base64"), max: MAX, quality: QUALITY },
  );
  if (!out) {
    console.log(file, "already within", MAX, "px");
    continue;
  }
  const buf = Buffer.from(out.data, "base64");
  writeFileSync(file, buf);
  console.log(file, `${out.w}x${out.h}`, `${Math.round(input.length / 1024)} KB -> ${Math.round(buf.length / 1024)} KB`);
}
await browser.close();
