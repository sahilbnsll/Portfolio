// One-off: cuts the hero portrait (public/img/sahil3.jpeg, shot against open sky) out of its
// background and writes public/img/portrait-cutout.png with a transparent sky. The sky is found
// by colour (blue, saturated, bright) and kept only where it connects to the photo's edge, so blue
// inside the figure is never punched out; the edge is feathered by blurring the mask.
// Usage: node scripts/make-cutout.mjs
import sharp from "sharp";

const SRC = "public/img/sahil3.jpeg";
const OUT = "public/img/portrait-cutout.png";

const { data, info } = await sharp(SRC).rotate().toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H, channels: C } = info;
if (C !== 3) throw new Error(`expected 3 channels, got ${C}`);
const sky = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) {
  const r = data[i * 3] / 255, g = data[i * 3 + 1] / 255, b = data[i * 3 + 2] / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const s = max === 0 ? 0 : (max - min) / max;
  let h = 0;
  if (max !== min) {
    if (max === r) h = ((g - b) / (max - min)) % 6;
    else if (max === g) h = (b - r) / (max - min) + 2;
    else h = (r - g) / (max - min) + 4;
    h *= 60; if (h < 0) h += 360;
  }
  sky[i] = h > 185 && h < 245 && s > 0.22 && max > 0.45 ? 1 : 0;
}
// keep sky pixels connected to the border
const keep = new Uint8Array(W * H);
const stack = [];
const push = (i) => { if (sky[i] && !keep[i]) { keep[i] = 1; stack.push(i); } };
for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
while (stack.length) {
  const i = stack.pop(); const x = i % W, y = (i - x) / W;
  if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (y > 0) push(i - W); if (y < H - 1) push(i + W);
}
const alpha = Buffer.alloc(W * H);
for (let i = 0; i < W * H; i++) alpha[i] = keep[i] ? 0 : 255;
const soft = await sharp(alpha, { raw: { width: W, height: H, channels: 1 } }).blur(1.2).extractChannel(0).raw().toBuffer();
const rgba = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) {
  rgba[i * 4] = data[i * 3]; rgba[i * 4 + 1] = data[i * 3 + 1]; rgba[i * 4 + 2] = data[i * 3 + 2]; rgba[i * 4 + 3] = soft[i];
}
// crop away the empty sky above the head (a few px of margin)
let top = 0;
find: for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (soft[y * W + x] > 24) { top = Math.max(0, y - 8); break find; }
await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
  .extract({ left: 0, top, width: W, height: H - top })
  .png({ compressionLevel: 9 })
  .toFile(OUT);
const m = await sharp(OUT).metadata();
console.log(`make-cutout: ${OUT} ${m.width}x${m.height}`);
