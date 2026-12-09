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

| Home (mobile lab) | Before the audit | Now (14-Card Deck & Bento) | Change |
|---|---|---|---|
| FCP | 2,776 ms | 1,640 ms | −41% |
| LCP | 5,544 ms | 2,952 ms | −47% |
| TBT until load | 1,976 ms | 744 ms | −62% |
| TBT, 8 s window (includes idle live map) | 5,615 ms | 2,890 ms | −49% |
| CLS | 0.014 | 0.001 | −93% |
| JS transferred | 772 KB | 754 KB | −2% |

Absolute numbers depend on how busy the machine is, so compare builds side by side. The script reports TBT until the load event separately: the 8 s window also holds work deliberately deferred to idle time (the live map).

### Performance budget
`npm run perf:budget` (production server on :3001) passes strictly against `perf-budget.json`: LCP ≤ 3,500 ms, TBT until load ≤ 1,500 ms, CLS ≤ 0.1, JS ≤ 820 KB, CSS ≤ 40 KB. Latest verified run: FCP 1,640 ms, LCP 2,952 ms, TBT until load 744 ms, CLS 0.001, JS 754 KB, CSS 38 KB. All thresholds passed.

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
| `/` | `https://www.sahilbansal.net` | Sahil Bansal \| DevOps & Cloud Engineer (AWS, Kubernetes, Terraform) | Enabled (`summary_large_image`) |
| `/projects` | `https://sahilbansal.net/projects` | Projects & Case Studies — Sahil Bansal | Enabled (`summary_large_image`) |
| `/projects/[slug]` | `https://sahilbansal.net/projects/[slug]` | `[Project Name] \| Sahil Bansal` | Dynamic route metadata; description is the project `summary` |
| `/blog` | `https://sahilbansal.net/blog` | Blog & Technical Writing — Sahil Bansal | Enabled (`summary_large_image`) |
| `/blog/[slug]` | `https://sahilbansal.net/blog/[slug]` | `[Post Title] — Sahil Bansal` | Dynamic article metadata, author & date |
| `/contact` | `https://sahilbansal.net/contact` | Contact — Sahil Bansal | Enabled (`summary_large_image`) |
| `/resume` | `https://sahilbansal.net/resume` | Interactive Resume — Sahil Bansal | Enabled (`summary_large_image`) |

### Per-page share cards (Phase 4)
- `src/app/projects/[slug]/opengraph-image.tsx` and `src/app/blog/[slug]/opengraph-image.tsx` (+ `twitter-image.tsx` re-exports) render a 1200×630 card per case study and article with `next/og`, statically at build (`generateStaticParams`). Shared renderer: `src/lib/og.tsx` (Desk & Paper palette, Newsreader title, Hanken text, static TTFs in `src/fonts/og/`, used only at build). The two pages no longer set `openGraph.images`; other routes still use `/og-image.png`.
- **Edge size limit (1 MB on the current Vercel plan).** The renderer alone (resvg WebAssembly + Satori) is about 0.75 MB compressed, so the image routes must stay lean: they read `src/data/*.json` directly with dependency-free helpers (`project-utils`, `blog-utils`) and must not import `src/lib/projects.ts` (zod) or `src/lib/blog.ts` (the whole icon library is bundled on the edge). The first deploy failed at 1.04 MB for that reason; now 873 KB (articles) and 888 KB (case studies) compressed. Check after a build with the per-function sizes in `.next/server/middleware-manifest.json`.

### Share cards for every page (2026-10-30)
Every page has its own Open Graph / X card from `src/lib/og.tsx` (Desk & Paper card, edge runtime): home (photo, "Open to work", stack chips), `/projects` (2x2 grid of project covers), `/blog`, `/resume` (photo, company chips), `/contact` (photo), `/privacy`, every case study (its cover + stack chips) and every article (date, reading time, tag chips). Files: `opengraph-image.tsx` + `twitter-image.tsx` in each segment.
- Pictures come from `public/img/og/` (JPEG copies of each project cover and the avatar; Satori reads JPEG/PNG only). They are **fetched from the site at render time**, not bundled, to stay under the 1 MB edge limit; a failed fetch draws the card without the picture. To add a project's picture: put `public/img/og/<slug>.jpg` (720x450).
- Page metadata no longer hard-codes `/og-image.png` (a page's `openGraph.images` would beat the segment's card file). `public/og-image.png` is now a copy of the home card, for anything that links it directly.
- `twitter:site` / `twitter:creator` = `@sahilbansalll` (`X_HANDLE`) on every page: a page's `twitter` object replaces the layout's whole object, so each page repeats them.

### Site files
- `/feed.xml`: RSS 2.0 of all published posts (`src/app/feed.xml/route.ts`), announced in the head via `alternates.types`.
- `/manifest.json`: site name, description, Desk palette colours, `id`, `scope`, `lang`, `categories`.
- `/.well-known/security.txt`: contact and expiry (renew before 2027-10-30).
- `/llms.txt`: who Sahil is, roles, experience and projects, for AI search tools.
- `rel="me"` on the footer and profile-card social links (identity links to the profiles that `sameAs` lists).
- Sitemap: home and `/projects` carry `lastModified` from the newest project `updated` / post date.

### MacBook intro and crawlers
The home page's MacBook intro (`src/components/intro/`) covers the page for the first 320vh of scroll. It is switched off before the first paint for crawlers and link-preview bots (user-agent match) and for very tall windows (`innerHeight > 1800`, how search engines render), so search engines always see the page's content.

### Structured Data (JSON-LD)
Implemented in `src/components/JsonLd.tsx` and `src/lib/seo.ts`:
- **Site-Wide**: one `Person` (`@id` `https://www.sahilbansal.net/#person`) with given/family name, alternate names (Sahil, sahilbnsll), photo, Gurugram address, occupations (DevOps Engineer, Cloud Engineer), skills, school and profiles. Every author/publisher on the site points at this id via `personRef`.
- **WebSite** (`#website`): alternate names, and the Person as author and publisher.
- **Home**: `ProfilePage` (`#profile`) whose `mainEntity` is the Person, so name searches resolve to the home page (2026-10-30).
- **Breadcrumbs**: `BreadcrumbList` (Home > Projects > case study) on every case study (`breadcrumbSchema()`).
- **Projects index**: `CollectionPage` whose `mainEntity` is an `ItemList` of every case study, plus breadcrumbs.
- **llms.txt**: `public/llms.txt` summarises who Sahil is, his roles and projects for AI search tools.
- **Home H1**: keeps the drawn greeting and adds an `sr-only` "Sahil Bansal, DevOps and Cloud Engineer", so the main heading carries the full name and role.
- **Photo alt text**: the hero photos name "Sahil Bansal" (image search for the name).
- **Blog**: `Blog` collection schema on `/blog` and `BlogPosting` schema on each hosted article (image = its own share card).
- **Case studies** (Phase 4): `TechArticle` on `/projects/[slug]` (headline, description, section, keywords, `about` = the tools, author; `dateModified` when the project records `updated`).
- **Sitemap**: project URLs carry `lastModified` when `projects.json` has an `updated: "YYYY-MM-DD"` for that project (optional field in `src/lib/schemas.ts`; no dates are invented).
- **Server HTML**: all home copy and the project cards (home and `/projects`) are in the initial HTML. Before Phase 4 the project grid rendered placeholder boxes until hydration.

---

### Mobile Usability & Breakpoint Architecture (WCAG 2.2 AA)

- **Comprehensive Breakpoints**: `xs` (420px), `sm` (640px), `md` (768px), `lg` (1024px), `xl` (1280px), `2xl` (1536px), `3xl` (1920px), and `4xl` (2560px) ensure graceful degradation and expansion.
- **Fluid Clamp Typography**: Fluid `clamp(...)` rules for `.title`, `.section-title`, and `.lead` eliminate abrupt text wrapping shifts, preserving a stable Cumulative Layout Shift (CLS score < 0.02).
- **Hero deck, footer name and cursor (2026-10-08)**: the hero photo deck loads at most 5 photos up front (the top card, `priority`, plus the next four; the rest load as they come near). The footer name is SVG drawn from code, so it loads no font and has no font-size to shift; its shutter loop (`requestAnimationFrame`) runs only while the pivot is travelling toward the pointer and stops at rest. The smooth cursor does work only while the mouse moves (one `requestAnimationFrame` per move burst), renders nothing on touch devices, and does not render on the server. None of the three added a dependency.
- **Certification cards (2026-10-08)**: `CertificationsSection` is a server component, so the section ships as HTML with no client JavaScript and no hydration. The curtain reveal is CSS only (a `clip-path` transition on `.cert-curtain`; compositor-friendly, no layout), and nothing was added to `package.json` (the reference used the `motion` package; it was not ported). The reveal slot has a fixed height (7.25rem) and the cards a minimum height (18rem), so opening the panel moves nothing.
- **About cards (2026-10-08)**: `AboutMe` is a server component (it was a client component with its own framer-motion arrival that duplicated the home page's `Reveal`), so the section ships as HTML with no client JavaScript and no hydration. The two animated blurred background blobs are now two static radial gradients, in line with the earlier removal of full-surface blur and filters, so nothing repaints while scrolling. The charts are drawn from seeded series (`lib/sparkline.ts`) instead of about 40 KB of pasted SVG path data. No new dependency.
- **Project cards (2026-10-08)**: `ProjectCard` is no longer a client component, so the card itself ships no client JavaScript (the grid wrapper `Projects.tsx` stays client for the filter and arrival; the picture goes through `ImageWithSkeleton`, a small client wrapper). The blurred "spotlight glow" wrapper behind each card was removed, so there is no blurred layer to paint or repaint while scrolling. Pictures are `next/image` requested at 960x540 with `sizes="(max-width: 768px) 100vw, 480px"` and `quality` 78, and load lazily (none is `priority`); the 16:9 box reserves the space, so there is no layout shift. Hover effects are `transform`, border-colour and shadow transitions only, and only where `hover: hover`.
- **Skills grid and dialog (2026-10-08, redesigned the same day as a logo cloud)**: the "skills & expertise" section does not import framer-motion (hover motion is CSS: a tint, a top bar and a staggered `transform` rise of the tiles, only where `hover: hover` and not under reduced motion; arrival comes from the home page's `Reveal`). The logos in the grid and in the dialog are the small local SVGs already in the site (via `getToolIcon`, through `next/image`, nothing fetched from a third party): each is drawn with `fill` inside a fixed-size plate (`sizes="56px"`), so a tall mark such as MongoDB (256 x 549) is contained instead of growing past its tile, and a cell shows at most three. A skill with no logo draws two initials as text instead of an image. The grid maths (`src/lib/logo-grid.ts`) and the `skill-explore` helper are pure and add no dependency.
- **Philosophy bento (2026-10-08)**: the four "engineering philosophy" cards (`src/components/philosophy/`) animate from CSS keyframes that change `transform` and `opacity` only (no filters, no layout properties; `src/lib/philosophy.test.ts` fails if a `ph-*` keyframe touches anything else), so they run on the compositor and cause no layout shift (the picture panel is a fixed `h-44`). Nothing loops: each picture is a one-shot story of about 5 s (every animation has one iteration and `fill-mode: both`, delays sequence it), started only when the card is 40% in view (once) or on pointer enter (at most once every 5 s), and it ends on the resting picture, which is also what the server HTML shows and what reduced-motion visitors always see (WCAG 2.2.2). The section is one small client island (`PhilosophyBento`: an `IntersectionObserver` and a `pointerenter` handler per card; the cards are still server-rendered HTML, so the text is in the initial HTML); it is no longer static HTML that never hydrates. No framer-motion, no new dependency, no image: the pictures are inline JSX and lucide icons already in the bundle.
- **Edge-to-Edge Safe Areas**: `viewportFit: "cover"` configured in root metadata to support edge-to-edge layouts on notch and Dynamic Island iPhones and iPads.
- **Touch Target Sizing (`.touch-target`)**:
  - Big MNC mobile standard: interactive elements provide at least a 44×44px hit area via zero-layout-shift `::after` pseudo-elements on coarse pointers (`@media (pointer: coarse)`).
  - Applied across all compact controls (`Button`, `CopyLinkButton`, filter tags, terminal command chips, radio topics, view mode toggle).
- **iOS Viewport Jump Prevention**:
  - On coarse pointer devices (`@media (pointer: coarse)`), form inputs (`input`, `select`, `textarea`) enforce a minimum `16px` (`1rem`) font size to prevent iOS Safari from zooming into input fields.
- **Contrast & Reduced Motion Compliance**:
  - Text contrast ratios exceed 4.5:1 against Desk & Paper surfaces.
  - Honors `prefers-reduced-motion: reduce` by zeroing out non-essential animation transitions while preserving spinner rotations to prevent apparent application freezing.

---

### Phase 7 Performance & Security Architecture (2026-10-08)

- **Pure SVG Architecture Diagram Engine**:
  - Case study architecture diagrams render statically as deterministic, theme-aware SVGs (`src/lib/flowchart.ts`).
  - Completely avoids client-side runtime `mermaid.js` execution, cutting initial client footprint and eliminating parsing CPU spikes.
- **Route Streaming Skeletons**:
  - Added App Router skeletons across `/` (`src/app/loading.tsx`), `/projects` (`src/app/projects/loading.tsx`), `/projects/[slug]` (`src/app/projects/[slug]/loading.tsx`), and `/blog` (`src/app/blog/loading.tsx`).
  - Prevents Cumulative Layout Shift (CLS < 0.001) during dynamic route transitions and suspense streaming.
- **Telemetry In-Memory Caching**:
  - `/api/stats` caches Vercel analytics in memory with a 60-second sliding window and exports `Cache-Control: public, s-maxage=60, stale-while-revalidate=120`, eliminating upstream Vercel API rate exhaustion.
- **API Sliding-Window Rate Limiting**:
  - `/api/chat` enforces in-memory IP rate limiting (25 requests/min) to prevent abuse and denial-of-wallet risks.
  - Caps inbound message strings to 3,000 characters per message and enforces strict payload array validation.
- **Enhanced Security Headers (`next.config.mjs`)**:
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-XSS-Protection: 1; mode=block`
  - `Cross-Origin-Opener-Policy: same-origin`
