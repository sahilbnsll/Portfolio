# Performance Optimization & SEO Architecture

Comprehensive overview of performance optimizations, SEO infrastructure, and accessibility adaptations integrated into the Sahil Bansal Portfolio, referencing patterns from [Reactive Resume](https://github.com/AmruthPillai/Reactive-Resume).

---

## 1. Performance Engineering

### Image Optimization (`next/image`)
- Replaced unoptimized `<img>` tags across `CoreSkillsExpertiseSection.tsx`, `SkillsSection.tsx`, and `stagger-testimonials.tsx` with Next.js `<Image />`.
- Configured explicit width/height and responsive sizes to eliminate Cumulative Layout Shift (CLS).
- Added `cdn.21st.dev` to `images.remotePatterns` in `next.config.mjs` for optimized image pipeline delivery.

### Bundle Splitting & Static Site Generation (SSG)
- **28/28 routes prerendered statically** at build time (`○ Static` / `● SSG`).
- Codebase decoupled via server/client boundary splits:
  - `src/app/projects/page.tsx` is a lightweight Server Component exporting SEO metadata, rendering `src/app/projects/ProjectsClient.tsx`.
  - Dynamic interactive components (3D skyline canvas, visitor analytics modal) are lazily loaded on demand to minimize First Load JS.

### CSS scoped to its feature (2026-10-07)
- The MapLibre stylesheet (70 KB raw / 10 KB gzip) used to be imported in `src/app/layout.tsx`, so every route downloaded it render-blocking. It is now imported by `src/components/ui/expand-map.tsx`, which only the home page reaches (via `next/dynamic`). Measured with `next build` (Phase 1, together with the font change and the removal of 15 unused components): render-blocking CSS on every route dropped from 210.9 KB to 134.5 KB raw (35.1 KB → 24.0 KB gzip). On `/` the map stylesheet now arrives with the map's lazy chunk instead of blocking first paint.

### Home page loading strategy (Phase 2, 2026-10-07)
- **Map credit**: a compact ⓘ in the banner’s top-left opens to the OpenFreeMap / OpenMapTiles / OpenStreetMap attribution (required by the data licence); it sits on the banner, so it also covers the static picture.
- **Hero map**: `src/components/HeroMap.tsx` paints a static picture of the live map's opening view as a CSS background (`public/img/map-light.webp` 35 KB / `map-dark.webp` 37 KB, captured by `scripts/capture-map.mjs`; only the current theme's file downloads). The live MapLibre map (`ui/expand-map.tsx`, ~200 KB JS + WebGL + tiles) mounts on `requestIdleCallback` after `load` (1.5 s timeout fallback for Safari), or on the first pointer/touch over the map, and only while the map is on screen. When it has rendered, the picture fades out over D3 and the usual fly-in plays.
- **Below the fold**: `src/components/LazyMount.tsx` mounts its child when it comes within 600 px of the viewport and reserves the measured height until then. Used for the GitHub skyline (`next/dynamic`, ~55 KB canvas engine) (the terminal is no longer mounted on the page at all: see below). Opening the page on a `/#section` deep link mounts it immediately.
- **Kept server-rendered on purpose**: the architecture walkthrough and testimonials. Their text is the section content; lazy-mounting would remove it from the HTML.
- **Recruiter view**: `InteractiveResume` is a `next/dynamic` chunk, loaded only when the view is switched.
- **framer-motion**: `<LazyMotion features={() => import("@/lib/motion-features")} strict>` in `Providers.tsx`; every component uses `m.*` (`strict` throws on a stray `motion.*`). `domMax` because drag and `layoutId` are used. Elements whose resting state is defined only by `animate` carry `initial={false}` so the server HTML already shows that state before the features chunk arrives.
- **Hero greeting**: `CharacterReveal` is pure CSS (`.char-in`), so it animates from the server HTML before hydration.
- **Hero photos**: `public/img/sahil1-8.jpeg` resized to a 1600 px long edge (`scripts/resize-photos.mjs`): 4.4 MB → 1.9 MB. Users already received next/image variants; this speeds cold optimiser runs and slims the repo.

Measured with `next build` and `scripts/measure-home.mjs` (production server, 375×812, 4× CPU slowdown, ~1.6 Mbps / 150 ms RTT, median of 5 runs, 8 s window after `load`):

| Metric (home) | Before Phase 2 | After Phase 2 |
|---|---|---|
| First Load JS (`next build`) | 435 kB | 399 kB |
| FCP | 2,796 ms | 2,168 ms |
| LCP | 3,808 ms (hero photo) | 2,800 ms (static map picture) |
| TBT | 3,563 ms | 2,235 ms |
| CLS | 0.013 | 0.013 |
| JS transferred in the window | 773 KB | 756 KB (the live map still loads at idle, now off the critical path) |

Other routes: `/resume` 173 → 145 kB, `/projects` 353 → 325 kB first-load JS (framer features now load async everywhere).

### Before vs after, measured side by side (2026-10-08)
The pre-audit commit (`a5f1f21`) was built in a separate worktree and measured back to back with the current build, same machine, same moment (`scripts/measure-home.mjs`, median of 5):

| Home (mobile lab) | Before the audit | Now | Change |
|---|---|---|---|
| FCP | 2,776 ms | 2,368 ms | −15% |
| LCP | 5,544 ms | 2,980 ms | −46% |
| TBT until load | 1,976 ms | 953 ms | −52% |
| TBT, 8 s window (includes the idle-time live map) | 5,615 ms | 3,134 ms | −44% |
| CLS | 0.014 | 0.013 | — |
| JS transferred | 772 KB | 755 KB | −2% |

Absolute numbers depend on how busy the machine is (the same old build measured 3.6 s TBT-in-window on day one and 5.6 s here), so compare builds side by side. The script now reports TBT until the load event separately: the 8 s window also holds work deliberately deferred to idle time (the live map), which made earlier single-build readings swing between 1.7 and 5.5 s.

### Performance budget
`npm run perf:budget` (production server on :3001) fails when the home page exceeds `perf-budget.json`: LCP 3,500 ms, TBT until load 1,500 ms, CLS 0.1, JS 820 KB, CSS 40 KB. Last run: LCP 2,688 ms, TBT until load 926 ms, CLS 0.013, JS 755 KB, CSS 34 KB.

### Terminal window (2026-10-08)
- One global window instead of an inline terminal. Its code (window, shell engine, the portfolio data it reads, `package.json` for `neofetch`) is a `next/dynamic` chunk (`TerminalHost`) that loads on first open, or on hover/focus of a button that opens it (`preload()`). Before it is opened the page carries only the header button, the launcher card and a small context. An e2e test checks it is not in the DOM or fetched until asked for.
- The home page no longer ships the inline terminal's lazy chunk and `LazyMount` slot for it.
- The window animates `transform` and `opacity` (framer-motion) and, for full screen, width, height, bottom and radius with CSS transitions on the same element (different properties, so they do not fight). Output arrives in at most ~16 bursts (a third of a second at most); simulated work shows a spinner and stops on Ctrl+C.
- Build info for `neofetch` comes from `NEXT_PUBLIC_COMMIT_SHA` / `NEXT_PUBLIC_COMMIT_REF` (Vercel's `VERCEL_GIT_COMMIT_SHA` / `_REF`, set in `next.config.mjs`); empty locally, shown as "local build".

### Server-rendered home (Phase 4, 2026-10-08)
- `src/components/home/HomePage.tsx` is a server component; interactive parts are client islands (`home/islands.tsx`). Project data is parsed on the server and passed to cards trimmed. The GitHub calendar is shared through `ContributionsContext` so it is serialized once.
- Measured: home first-load JS 399 → 397 kB (page chunk 36.8 → 31.6 kB), `/projects` 326 → 293 kB. Home HTML 255 → 313 KB raw (42 KB gzip), the cost of the server-component payload.
- Lab timings: see "Before vs after, measured side by side" above (the single-build runs at the time swung 1.7–5.5 s because the metric included idle-time work).

### Design-system consolidation (Phase 3, 2026-10-07)
Performance-neutral by design: FCP 2,132 ms, LCP 2,964 ms, TBT 2,124 ms, CLS 0.013 (same lab method), home first-load JS 399 kB. Render-blocking CSS fell 134.5 → 124.7 KB raw (24.0 → 22.7 KB gzip) from fewer one-off utility classes.

### Fonts (2026-10-07)
- Hanken Grotesk and Newsreader are self-hosted with `next/font/local` (latin subsets of the Google Fonts variable files in `src/fonts/`). Same files and preload behaviour as `next/font/google`, but builds, dev and CI no longer fetch from `fonts.googleapis.com` (a slow fetch was breaking Turbopack dev with "Can't resolve '@vercel/turbopack-next/internal/font/google/font'").

### Scroll Performance & Zero-Jitter Motion
- The decorative full-screen layers (drifting lines, particles, grain) were removed on 2026-10-07. The map's cloud layer still pauses during active scrolling (`src/lib/scroll-activity.ts`, `data-scrolling` attribute).
- Large cards and section panels utilize solid tinted backgrounds rather than expensive `backdrop-filter: blur(...)`, reserving glassmorphism exclusively for sticky floating headers and small pill badges.

---

## 2. Search Engine Optimization (SEO)

### Route-Level Metadata Architecture
Every primary route exports structured, self-contained Next.js `Metadata`:

| Route | Canonical URL | Title | OpenGraph / Twitter Cards |
|---|---|---|---|
| `/` | `https://sahilbansal.net` | Sahil Bansal — DevOps & Cloud Infrastructure Engineer | Enabled (`summary_large_image`) |
| `/projects` | `https://sahilbansal.net/projects` | Projects & Case Studies — Sahil Bansal | Enabled (`summary_large_image`) |
| `/projects/[slug]` | `https://sahilbansal.net/projects/[slug]` | `[Project Name] — Case Study` | Dynamic route metadata with project summary |
| `/blog` | `https://sahilbansal.net/blog` | Blog & Technical Writing — Sahil Bansal | Enabled (`summary_large_image`) |
| `/blog/[slug]` | `https://sahilbansal.net/blog/[slug]` | `[Post Title] — Sahil Bansal` | Dynamic article metadata, author & date |
| `/contact` | `https://sahilbansal.net/contact` | Contact — Sahil Bansal | Enabled (`summary_large_image`) |
| `/resume` | `https://sahilbansal.net/resume` | Interactive Resume — Sahil Bansal | Enabled (`summary_large_image`) |

### Per-page share cards (Phase 4)
- `src/app/projects/[slug]/opengraph-image.tsx` and `src/app/blog/[slug]/opengraph-image.tsx` (+ `twitter-image.tsx` re-exports) render a 1200×630 card per case study and article with `next/og`, statically at build (`generateStaticParams`). Shared renderer: `src/lib/og.tsx` (Desk & Paper palette, Newsreader title, Hanken text, static TTFs in `src/fonts/og/`, used only at build). The two pages no longer set `openGraph.images`; other routes still use `/og-image.png`.
- **Edge size limit (1 MB on the current Vercel plan).** The renderer alone (resvg WebAssembly + Satori) is about 0.75 MB compressed, so the image routes must stay lean: they read `src/data/*.json` directly with dependency-free helpers (`project-utils`, `blog-utils`) and must not import `src/lib/projects.ts` (zod) or `src/lib/blog.ts` (the whole icon library is bundled on the edge). The first deploy failed at 1.04 MB for that reason; now 873 KB (articles) and 888 KB (case studies) compressed. Check after a build with the per-function sizes in `.next/server/middleware-manifest.json`.

### Structured Data (JSON-LD)
Implemented in `src/components/JsonLd.tsx` and `src/lib/seo.ts`:
- **Site-Wide**: `Person` schema with career profile, job title, and social links (`GitHub`, `LinkedIn`, `Medium`).
- **WebSite**: Sitelinks searchbox definition and publisher schema.
- **Blog**: `Blog` collection schema on `/blog` and `BlogPosting` schema on each hosted article (image = its own share card).
- **Case studies** (Phase 4): `TechArticle` on `/projects/[slug]` (headline, description, section, keywords, `about` = the tools, author; `dateModified` when the project records `updated`).
- **Sitemap**: project URLs carry `lastModified` when `projects.json` has an `updated: "YYYY-MM-DD"` for that project (optional field in `src/lib/schemas.ts`; no dates are invented).
- **Server HTML**: all home copy and the project cards (home and `/projects`) are in the initial HTML. Before Phase 4 the project grid rendered placeholder boxes until hydration.

---

### Mobile Usability & Breakpoint Architecture (WCAG 2.2 AA)

- **Comprehensive Breakpoints**: `xs` (420px), `sm` (640px), `md` (768px), `lg` (1024px), `xl` (1280px), `2xl` (1536px), `3xl` (1920px), and `4xl` (2560px) ensure graceful degradation and expansion.
- **Fluid Clamp Typography**: Fluid `clamp(...)` rules for `.title`, `.section-title`, `.lead`, and wordmarks eliminate abrupt text wrapping shifts, preserving a stable Cumulative Layout Shift (CLS score < 0.02).
- **Edge-to-Edge Safe Areas**: `viewportFit: "cover"` configured in root metadata to support edge-to-edge layouts on notch and Dynamic Island iPhones and iPads.
- **Touch Target Sizing (`.touch-target`)**:
  - Big MNC mobile standard: interactive elements provide at least a 44×44px hit area via zero-layout-shift `::after` pseudo-elements on coarse pointers (`@media (pointer: coarse)`).
  - Applied across all compact controls (`Button`, `CopyLinkButton`, filter tags, terminal command chips, radio topics, view mode toggle).
- **iOS Viewport Jump Prevention**:
  - On coarse pointer devices (`@media (pointer: coarse)`), form inputs (`input`, `select`, `textarea`) enforce a minimum `16px` (`1rem`) font size to prevent iOS Safari from zooming into input fields.
- **Contrast & Reduced Motion Compliance**:
  - Text contrast ratios exceed 4.5:1 against Desk & Paper surfaces.
  - Honors `prefers-reduced-motion: reduce` by zeroing out non-essential animation transitions while preserving spinner rotations to prevent apparent application freezing.
