# Fonts (self-hosted)

Loaded with `next/font/local` in `src/app/layout.tsx`, so no request to Google Fonts is made at build, dev or run time.

| File | Family | Axes | Source | Licence |
|---|---|---|---|---|
| `hanken-grotesk-latin.woff2` (35 KB) | Hanken Grotesk, `--font-sans` | wght 100–900 | Google Fonts latin subset (v12) | SIL OFL 1.1 |
| `newsreader-latin.woff2` (132 KB) | Newsreader, `--font-serif` | wght 200–800, opsz 6–72 | Google Fonts latin subset (v26) | SIL OFL 1.1 |
| `newsreader-italic-latin.woff2` (147 KB) | Newsreader italic | wght 200–800, opsz 6–72 | Google Fonts latin subset (v26) | SIL OFL 1.1 |
| `material-symbols-rounded.woff2` (52 KB) | Material Symbols Rounded 300, `--font-icons` | none (static subset of 150 glyphs) | Reactive Resume's subset (MIT project; font Apache 2.0) | Apache 2.0 |

The latin subset covers U+0000–00FF, general punctuation (U+2000–206F) and a few symbols; characters outside it fall back to the system font, as they did with `next/font/google` and `subsets: ["latin"]`.

To refresh a file, request the family's `css2` URL with a current Chrome user agent and download the `/* latin */` `src` URL.

## Share-card fonts (`og/`)

`og/Newsreader-Medium.ttf`, `og/HankenGrotesk-Regular.ttf`, `og/HankenGrotesk-SemiBold.ttf`: static TTF instances (Google Fonts, SIL OFL 1.1) used only by `src/lib/og.tsx` to draw the per-page Open Graph images. Satori cannot read woff2 or variable fonts, so these are separate from the files above, and they are never sent to the browser.
