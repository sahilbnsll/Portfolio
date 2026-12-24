import type { Config } from "tailwindcss";

// Colours are RGB triplets in CSS variables (src/app/globals.css) so opacity modifiers work:
// bg-ink/10, text-accent/80. Light and dark values are swapped on html.dark.
const c = (v: string) => `rgb(var(${v}) / <alpha-value>)`;

const config: Config = {
  darkMode: "selector",
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}"],
  // Colours carry their own opacity (bg-ink/10), so the bg-opacity-* family and the variable it puts in
  // every colour rule are left out of the stylesheet.
  corePlugins: { backgroundOpacity: false, borderOpacity: false, divideOpacity: false, placeholderOpacity: false, ringOpacity: false, textOpacity: false },
  theme: {
    extend: {
      colors: {
        paper: c("--paper"),
        panel: c("--panel"),
        ink: c("--ink"),
        "ink-2": c("--ink-2"),
        "ink-3": c("--ink-3"),
        line: c("--line"),
        frame: c("--frame"),
        shade: c("--shade"),
        flood: c("--flood"),
        "flood-ink": c("--flood-ink"),
        accent: c("--accent"),
        "accent-ink": c("--accent-ink"),
        ok: c("--ok"),
        night: c("--night"),
        "night-ink": c("--night-ink"),
        "night-2": c("--night-2"),
        // The terminal window (src/components/terminal): always dark.
        term: { DEFAULT: c("--term-bg"), chrome: c("--term-chrome"), key: c("--term-key"), line: c("--term-line"), fg: c("--term-fg"), "fg-2": c("--term-fg-2"), muted: c("--term-muted"), accent: c("--term-accent"), warn: c("--term-warn"), info: c("--term-info"), error: c("--term-error") },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      boxShadow: {
        e1: "0 1px 2px rgb(0 0 0 / 0.06), 0 1px 1px rgb(0 0 0 / 0.04)",
        e2: "0 10px 30px -12px rgb(0 0 0 / 0.35)",
        e3: "0 30px 80px -20px rgb(0 0 0 / 0.55)",
      },
      maxWidth: { page: "76rem", prose: "42rem" },
      screens: { xs: "420px" },
    },
  },
  plugins: [],
};
export default config;
