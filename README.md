# Sahil Bansal: portfolio

The portfolio of Sahil Bansal, DevOps & Platform Engineer in Gurugram, India: case studies, writing, an interactive résumé, an AI assistant and a terminal that explores the site.

Live: <https://www.sahilbansal.net>

## The site

It reads as a comic: inked panels, screentone, hard offset shadows, Newsreader display type and Bangers lettering, in a light (paper and ink) and a dark theme.

| Route | What it is |
|---|---|
| `/` | Ten chapters: hero, results and where I've shipped, a scroll comic ("how I work") that floods into selected work, experience, toolbox, GitHub activity, terminal, recommendations, writing, services and contact. A chapter rail appears on wide screens. |
| `/projects`, `/projects/[slug]` | Case studies from `src/data/projects.json`. The merchant platform adds a request walkthrough and a "ship a change" pipeline simulator (`#architecture`, also `/architecture`). |
| `/blog`, `/blog/[slug]` | Articles from `src/data/blog.json` and `blog-content.json`; posts first published on Medium or LinkedIn link to the original. |
| `/resume` | Interactive résumé (filter by skill), which also prints to the one-page PDF. |
| `/about`, `/contact` | Principles, how a project runs, education and certifications; a letter-style contact form with a map. |
| `/privacy`, `/terms`, `/cookies` | The small print. |

Also: an AI assistant (`src/components/chat`, `src/app/api/chat`) answering from the site's own data across several providers; a read-only zsh-style terminal over the site's content (`src/lib/terminal`, open from the header or with `` Ctrl+` ``); share links on articles, case studies and the footer.

## SEO and sharing

- Per-page metadata, canonical URLs and JSON-LD (Person, WebSite, ProfilePage, WebPage, BreadcrumbList, BlogPosting, TechArticle) from `src/lib/seo.ts` and `src/lib/seo-pages.ts`. Long article titles carry a shorter `seoTitle`.
- Share cards for every page, drawn on the edge by `src/lib/og.tsx` (next/og) in the site's comic style. Case-study covers come from `public/img/og/`, built by `npm run og:pictures`.
- `sitemap.xml`, `robots.txt`, `feed.xml` (RSS), `manifest.webmanifest`, and `llms.txt`, all generated from the same data as the pages.

## Stack

Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS 3, motion, next-themes, zod. Self-hosted fonts (`src/fonts`), no third-party scripts or images at run time (see the CSP in `next.config.mjs`). Images are served as pre-resized WebP from `public/img-opt` (`scripts/optimize-images.mjs`, run before `dev` and `build`). Hosted on Vercel.

## Working on it

```bash
npm install
cp .env.example .env.local   # AI provider keys, Formspree form id; all optional
npm run dev                  # http://localhost:3000
```

| Script | Does |
|---|---|
| `npm run typecheck`, `npm run lint` | TypeScript and ESLint |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright, Chromium; reuses a dev server on :3000) |
| `npm run build` | Production build |
| `npm run resume:pdf` | Prints `/resume` to `public/Sahil_Bansal_Resume.pdf` (needs the site running; refuses anything but one page) |
| `npm run og:pictures` | Rebuilds the case-study pictures for share cards |
| `npm run perf` | Measures the home page on a phone profile |

## Where things live

- Content: `src/data/*.json` (projects, blog, career, education, certifications, skills, testimonials, home page copy, services)
- Pages: `src/app`; components by area in `src/components` (`home`, `projects`, `resume`, `contact`, `chat`, `terminal`, `footer`, `ui`)
- Design notes: `DESIGN.md`; the December 2026 audit that drove the current round of fixes: `docs/AUDIT_2026-12-09.md`. Older docs describe earlier versions of the site and are kept in `docs/archive/`.

Content and code © Sahil Bansal. Fonts are under the SIL Open Font License (`src/fonts/README.md`).
