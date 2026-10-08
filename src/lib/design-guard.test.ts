import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Design-system guard (Phase 3). Colour comes from semantic tokens (tailwind.config.ts):
// accent-text / primary / accent-soft for action, selection and success; danger, warn, info
// for signals; term-* for the always-dark terminal surfaces. Raw palette classes such as
// `text-emerald-500` bypass the theme and drift between light and dark.
//
// Allowed on purpose: white and black (scrims, logo plates, photo frames) and arbitrary
// hex values, which are kept for brand data (LinkedIn blue, tool logos, canvas palettes).

const SRC = join(__dirname, "..");
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(tsx|ts)$/.test(name) && !/\.test\.ts$/.test(name) ? [path] : [];
  });

const PALETTE =
  /(?<![\w-])(?:[a-z-]+:)*(?:text|bg|border|ring|from|via|to|fill|stroke|outline|decoration|divide|placeholder|caret|shadow|accent)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}(?:\/\d+)?(?![\w-])/g;

// Trailing important (`size-3!`) and the `starting:` variant are Tailwind 4 syntax and
// compile to nothing in Tailwind 3. Checked only on lines that carry class names, so prose
// such as "Hi!" is ignored.
const V4_ONLY = /(?<![\w-])(?:[\w-]+:)*[a-z][\w-]*-[\w[\]().%/#-]*[a-z0-9\])]!(?=[\s"'`])|(?<![\w-])starting:[\w-]/g;
const CLASS_LINE = /className|cva\(|\bcn\(|clsx\(|_CLASS\b|_SLOT\b/;

function offenders(pattern: RegExp, onlyClassLines = false) {
  return files(SRC).flatMap((file) =>
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .flatMap((line, i) =>
        onlyClassLines && !CLASS_LINE.test(line)
          ? []
          : (line.match(pattern) ?? []).map((m) => `${relative(SRC, file)}:${i + 1} ${m}`),
      ),
  );
}

describe("design guard", () => {
  it("uses semantic colour tokens, not raw Tailwind palette classes", () => {
    expect(offenders(PALETTE)).toEqual([]);
  });

  it("uses no Tailwind 4-only syntax (this project is on Tailwind 3)", () => {
    expect(offenders(V4_ONLY, true)).toEqual([]);
  });

  it("sets text sizes from the type scale, not arbitrary pixel values", () => {
    // text-display … text-micro (tailwind.config.ts). Icon glyph sizing ([data-slot=icon]) is not text.
    const px = /(?<![\w-])(?:[a-z-]+:)*text-\[\d+(?:\.\d+)?px\](?![\w-])/g;
    expect(offenders(px).filter((o) => !o.includes("[data-slot=icon]") && !o.startsWith("components\\ui\\Badge") && !o.startsWith("components/ui/Badge"))).toEqual([]);
  });

  it("transitions named properties, never `transition-all` (layout must not animate)", () => {
    expect(offenders(/(?<![\w-])(?:[a-z-]+:)*transition-all(?![\w-])/g)).toEqual([]);
  });
});
