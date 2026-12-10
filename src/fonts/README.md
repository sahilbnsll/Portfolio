# Fonts (self-hosted)

Loaded with `next/font/local` in `src/app/layout.tsx`, so no request to Google Fonts is made at build, dev or run time.

| File | Family | Axes | Source | Licence |
|---|---|---|---|---|
| `hanken-grotesk-latin.woff2` (35 KB) | Hanken Grotesk, `--font-sans` | wght 100–900 | Google Fonts latin subset (v12) | SIL OFL 1.1 |
| `newsreader-latin.woff2` (95 KB) | Newsreader, `--font-serif` | wght 400–700, opsz 6–72 | Google Fonts latin subset (v26), weight axis narrowed | SIL OFL 1.1 |
| `newsreader-italic-latin.woff2` (106 KB) | Newsreader italic | wght 400–700, opsz 6–72 | Google Fonts latin subset (v26), weight axis narrowed | SIL OFL 1.1 |
| `comic-neue-latin.woff2`, `comic-neue-bold-latin.woff2`, `comic-neue-bold-italic-latin.woff2` (~20 KB each) | Comic Neue 400 / 700 / 700 italic, `--font-hand`: manga lettering in the contact letter | none (static) | Google Fonts latin subset (v9) | SIL OFL 1.1 |
| `bangers-latin.woff2` (24 KB) | Bangers, `--font-comic`: comic display caps (the letter's title, button and stamp) | none (static) | Google Fonts latin subset (v25) | SIL OFL 1.1 |

The latin subset covers U+0000–00FF, general punctuation (U+2000–206F) and a few symbols; characters outside it fall back to the system font, as they did with `next/font/google` and `subsets: ["latin"]`.

The site only sets Newsreader at 400–700, so its weight axis was cut to that range (saves ~78 KB; the shapes inside the range are unchanged):

```sh
pip install fonttools brotli
fonttools varLib.instancer newsreader-latin.woff2 wght=400:700 -o newsreader-latin.woff2
```

If a page ever needs a weight outside 400–700, fetch the full file again. To refresh a file, request the family's `css2` URL with a current Chrome user agent and download the `/* latin */` `src` URL.

## Share-card fonts (`og/`)

`og/HankenGrotesk-Regular.ttf`, `og/HankenGrotesk-SemiBold.ttf`: static TTF instances (Google Fonts, SIL OFL 1.1) used only by `src/lib/og.tsx` to draw the per-page Open Graph images. Satori cannot read woff2 or variable fonts, so these are separate from the files above, and they are never sent to the browser.
