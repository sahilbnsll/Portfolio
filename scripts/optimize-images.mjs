// Writes resized WebP copies of public/img into public/img-opt, one per width in IMAGE_WIDTHS
// (src/lib/image-loader.ts serves them to next/image). Runs before `dev` and `build`; copies newer
// than their source are kept, so repeat runs only do new or changed pictures.
// Output: public/img-opt/<path in img>-<width>.webp, e.g. img-opt/project-lumacv.jpg-640.webp.
import { mkdir, readdir, stat } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import sharp from "sharp";

// Keep in step with IMAGE_WIDTHS in src/lib/image-loader.ts (checked by image-loader.test.ts).
export const WIDTHS = [64, 128, 256, 384, 640, 828, 1200, 1920];
const SRC = "public/img";
const OUT = "public/img-opt";
const RASTER = /\.(?:jpe?g|png|webp|avif)$/i;

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (relative(SRC, p) !== "og") yield* walk(p); // share cards are served as they are
    } else if (RASTER.test(e.name)) yield p;
  }
}

const mtime = (p) => stat(p).then((s) => s.mtimeMs, () => 0);

const jobs = [];
for await (const file of walk(SRC)) {
  const rel = relative(SRC, file).split(sep).join("/");
  const srcTime = await mtime(file);
  for (const w of WIDTHS) {
    const out = join(OUT, `${rel}-${w}.webp`);
    jobs.push({ file, out, w, srcTime });
  }
}

let made = 0;
const queue = [...jobs];
const worker = async () => {
  for (let job = queue.shift(); job; job = queue.shift()) {
    if ((await mtime(job.out)) > job.srcTime) continue;
    await mkdir(dirname(job.out), { recursive: true });
    await sharp(job.file)
      .rotate() // honour camera orientation
      .resize({ width: job.w, withoutEnlargement: true })
      .webp({ quality: job.w <= 128 ? 70 : 76 })
      .toFile(job.out);
    made++;
  }
};
await Promise.all(Array.from({ length: 4 }, worker));
console.log(`optimize-images: ${made} written, ${jobs.length - made} up to date`);
