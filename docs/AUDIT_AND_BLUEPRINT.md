# Portfolio audit against Reactive Resume, and implementation blueprint

Audit date: 2026-10-07. Audited: the current workspace (`a5f1f21` plus the uncommitted design-system edits made since), compared with `C:\Users\Lenovo\Desktop\reactive-resume` (RR v6, "Desk & Paper"). **No code was changed for this audit.**

Primary RR sources read: `apps/web/DESIGN.md` (the design spec), `packages/ui/src/styles/globals.css`, `packages/ui/src/components/*` (button, tabs, segmented-control, collapsible, badge, icon), `apps/web/src/router.tsx`, `routes/__root.tsx`, `libs/motion.ts`, `features/theme/*`, `features/homepage/scroll.ts`, `routes/_home/-sections/header.tsx`, `lefthook.yml`, `.github/workflows`.

Format of each recommendation: **Current → RR pattern → Proposed change → Benefit → Priority → Files.** Priorities: **P0** = bug or large measurable cost, do first; **P1** = high impact; **P2** = polish/consistency; **P3** = nice to have. RR is a document editor; patterns are adapted to a personal portfolio, not copied.

---

## 0. Snapshot

| Metric | Value |
|---|---|
| `.tsx` files / marked `"use client"` | 125 / 85 |
| framer-motion importers / `LazyMotion` / `MotionConfig` | 25 / 0 / 0 |
| Icon sources | lucide-react in 46 files, Material Symbols in 6, react-icons referenced in 4, simple-icons in 1 |
| Raw palette classes (`emerald-500`, `amber-400`, …) | 223 in 26 files |
| Hex colours in `.tsx` | 148 |
| `transition-all` | 34 |
| `: any` / `as any` | 45; `eslint-disable` 7; `console.log` 4 |
| Components never imported | 14 (listed in §7) |
| CI workflows / git hooks | none / none |
| Tests | 13 unit (Vitest), 8 e2e (Playwright), all passing |
| Home first-load JS (last build) | ~434 kB (page 54 kB + shared 88 kB + chunks) |

---

## 1. Performance (loading strategy, bundle, rendering)

**P0-1 · Map stylesheet on every page**
- Current: `import "maplibre-gl/dist/maplibre-gl.css"` in `src/app/layout.tsx` (70 KB unminified) ships to every route, including blog, contact and case studies that have no map.
- RR: styles live with the feature that uses them (`landing.css` belongs to the homepage feature).
- Proposed: import the CSS inside `src/components/ui/expand-map.tsx` (client component, already dynamically imported).
- Benefit: −70 KB render-blocking CSS on every non-home route; faster FCP site-wide.
- Files: `src/app/layout.tsx`, `src/components/ui/expand-map.tsx`.

**P0-2 · Interactive WebGL map loads immediately at the top of the home page**
- Current: `LocationMap` is `dynamic({ ssr: false })` but mounts on load above the fold, pulling maplibre-gl (~200 KB gz), a WebGL cloud shader and remote vector tiles before the visitor has done anything. It is the largest single cost on the LCP path.
- RR: "loading placeholders stay at their final size"; heavy interactive things are loaded on intent (router `defaultPreload: "intent"`).
- Proposed: render a static, theme-aware map image (pre-captured light/dark PNG/WebP of the same view, with the IST clock overlay as HTML) and swap in the live map on first pointer/focus interaction or `requestIdleCallback` after load. Keep the exact footprint so nothing shifts.
- Benefit: large LCP/TBT win on the most-visited page; no WebGL context at load (also removes the context-loss errors seen in testing).
- Files: `src/components/HomePageClient.tsx`, `src/components/ui/expand-map.tsx`, `src/components/ui/cloudscape.tsx`, `public/img/map-{light,dark}.webp` (new).

**P1-3 · framer-motion without LazyMotion**
- Current: 25 files import the full `motion` component; no `LazyMotion`, no global `MotionConfig`.
- RR: `<LazyMotion features={domMax}>` + `<MotionConfig reducedMotion="user">` in `__root.tsx`.
- Proposed: wrap `Providers` in `LazyMotion` (`domAnimation` is enough for most of the site; `domMax` only if layout/drag is needed site-wide — `layoutId` pill and drag are used, so `domMax`, or load `domMax` lazily) and `MotionConfig reducedMotion="user"`; switch `motion.*` to `m.*`.
- Benefit: smaller framer runtime in the initial bundle; reduced-motion honoured everywhere automatically, so the 12 per-component `usePrefersReducedMotion` branches can be simplified.
- Files: `src/components/Providers.tsx`, all 25 framer importers.

**P1-4 · Below-the-fold heavy components bundled eagerly**
- Current: `HomePageClient.tsx` statically imports `InteractiveTerminal` (now the last section), `GitHubActivitySection` → `contribution-skyline.tsx` (~1,400-line canvas engine), `TestimonialsSection`/`stagger-testimonials`, `SystemWalkthrough`, and `InteractiveResume` (only used in recruiter view).
- RR: code splitting per route and feature; nothing heavy on the initial path.
- Proposed: `next/dynamic` for terminal, skyline, testimonials, walkthrough and `InteractiveResume`, each with a same-size, still placeholder; mount when the section nears the viewport (IntersectionObserver wrapper, `rootMargin: 600px`).
- Benefit: materially smaller home JS and hydration cost; faster TTI on mobile.
- Files: `src/components/HomePageClient.tsx`, new `src/components/LazySection.tsx`.

**P1-5 · Whole home page is one client component**
- Current: `HomePageClient.tsx` (~450 lines, `"use client"`) renders every section, so all of it hydrates; 85 of 125 components are client components.
- RR: the marketing page is prerendered with headings and copy in the initial HTML; interactivity is isolated.
- Proposed: make the page a server component composed of section components; keep only interactive islands client-side (hero swipe cards, map, segmented sections, walkthrough, terminal, chat). Static sections (philosophy, posts list, about copy, certifications list) become server components.
- Benefit: less JS, less hydration, better SEO text-in-HTML, simpler mental model.
- Files: `src/app/page.tsx`, `src/components/HomePageClient.tsx` (split), section components.

**P2-6 · Oversized source photos**
- Current: hero photos `public/img/sahil1..8.jpeg` total 4.6 MB; Next resizes on request, but every first request pays origin decode and the repo carries the weight.
- Proposed: pre-resize to ≤1600 px long edge, WebP/AVIF, ~150–250 KB each; keep `priority` only on the first visible card.
- Benefit: faster image optimizer cold paths, smaller repo/deploys.
- Files: `public/img/sahil*.jpeg`, `src/components/SwipeCards.tsx`.

**P2-7 · Decorative infinite animations**
- Current: 13 `animate-pulse` and 4 `animate-ping` (status dots, skeletons, badges).
- RR: "Loading placeholders stay still"; motion only for state changes; status spinners are the only exception.
- Proposed: still skeletons; keep at most one live "pulse" for real status (e.g. "Live" in stats); remove pings from decorative badges.
- Benefit: calmer UI, fewer composited layers, no distraction.
- Files: `HomePageClient.tsx` (map skeleton), `VisitStats.tsx`, `AvailableForWorkBadge.tsx`, `SkillsExplorer.tsx`, others found by `grep animate-p`.

**P3-8 · Route-intent prefetch**
- Current: Next `<Link>` prefetches in production when links enter the viewport — already good.
- RR: `defaultPreload: "intent"`.
- Proposed: nothing required; optionally `prefetch={false}` on rarely used footer links to save bandwidth.

---

## 2. Design system: tokens, colour, typography, icons

**P1-9 · Raw palette colours and hex values bypass the tokens**
- Current: 223 Tailwind palette classes in 26 files (`text-emerald-600`, `bg-green-500/10`, `text-amber-500`…) and 148 hex colours in components.
- RR: "Don't introduce arbitrary app colors or palette classes such as `amber-600`; use semantic tokens." Signals: `accent-soft/accent-text` (success), `warn-*`, `danger-*`, `info-*`.
- Proposed: map every usage to semantic tokens (your edits already added `warn`, `danger`, `info` and `accent-card` tokens to `tailwind.config.ts`). Keep brand hexes only where they are brand data (tool logos, company colours). Add an ESLint rule (`no-restricted-syntax` regex on className) or a tiny unit test that fails on new palette classes.
- Benefit: one coherent palette in both themes; dark mode correctness by construction.
- Files: the 26 files (largest: `AvailableForWorkBadge`, `StatsOverview`, `CertificationsSection`, `ChatActionCard`, `SkillsSection`, `HomePageClient`, `ProjectCard`).

**P1-10 · Reserve the accent for action, selection and progress**
- Current: green appears decoratively (pulsing dots, badges, ticks, eyebrow text like `$ cat ~/resume.yaml` in emerald, "Open to work" pills, terminal accents).
- RR principle 2: "Reserve accent fills for that action, selection, and progress."
- Proposed: one primary action per view (hero: "Book a call" or "Download resume", not both filled); decorative greens → `ink-2`/`ink-3`; keep accent for selected tab, active rail stop, primary CTA, success states.
- Benefit: clearer hierarchy; the CTA actually stands out.
- Files: `HomePageClient.tsx` (hero), `AvailableForWorkBadge.tsx`, `ProfileLinks.tsx`, `InteractiveTerminal.tsx`.

**P1-11 · A real type scale instead of ad-hoc sizes**
- Current: `.title` + many hand-set `text-[13px]`, `text-[11px]`, `text-[15px]`, `text-[2rem]`; Newsreader sometimes used for small text.
- RR: named scale — display 44/48, title 30/36, sheet-title 22/28 (Newsreader 500); heading 20/28, section-heading 17/24, label 15/22, body 15/24, ui 14/20, small 13/18, caption 12/16 (Hanken); mono 12/16. "Don't use Newsreader for small functional text."
- Proposed: add these as Tailwind `fontSize` tokens (`text-display`, `text-title`, `text-heading`, `text-body`, `text-small`, `text-caption`, `text-mono`) and replace arbitrary sizes. Section titles = `text-title font-serif`; card titles = `text-heading font-sans font-semibold`.
- Benefit: consistent rhythm; faster future work; fewer one-off decisions.
- Files: `tailwind.config.ts`, `globals.css`, components using `text-[NNpx]`.

**P2-12 · One icon system**
- Current: Lucide (46 files), Material Symbols (6), react-icons (4), simple-icons (1), plus local SVG tool icons.
- RR: Material Symbols Rounded 300 for all app icons (20 px desktop, 24 px touch, outline by default, filled for selected nav); brand marks are separate.
- Proposed: UI chrome icons → `Icon` (Material). Brand/tool logos → existing `tool-icons` SVGs + simple-icons. Keep Lucide only where the subset lacks a glyph *and* the glyph is needed; better, extend the subset (needs the full Material Symbols font + a subsetting script like RR's `icons:build`, using `fonttools pyftsubset`). Remove react-icons.
- Benefit: visual consistency, smaller bundle, one way to add an icon.
- Files: `src/components/ui/icon.tsx`, `src/fonts/`, a new `scripts/build-icons` (Python/Node), 46 Lucide importers.

**P2-13 · Docs drift from code**
- Current: `docs/DESIGN_SYSTEM.md` lists the accent as emerald `#10b981` in §1 but forest `#2E6F40` in §2; `docs/PERFORMANCE_AND_SEO.md` says background lines/particles pause while scrolling, but those layers were removed.
- Proposed: single source of truth — generate the token table from `globals.css` (small script) or keep the doc minimal and link to the CSS.
- Files: `docs/DESIGN_SYSTEM.md`, `docs/PERFORMANCE_AND_SEO.md`.

---

## 3. Reusable components to standardise (RR primitives worth adopting)

| # | Pattern | Current | Proposed | Priority | Files |
|---|---|---|---|---|---|
| P1-14 | **IconButton** (label required, tooltip, `touch-target`) | `ICON_BUTTON` string constants duplicated in `SkillNavigator.tsx` and `SystemWalkthrough.tsx`; ad-hoc icon buttons elsewhere | `ui/icon-button.tsx`: `aria-label` required by type, built-in tooltip, sizes 28–44 px, `touch-target` | P1 | new primitive; header, chat, walkthrough, navigator, dialogs |
| P1-15 | **Section** (title + description + optional action) | Each section hand-rolls `h2.title` + `p` (HomePageClient, Experience, CoreSkills, SectionHeader) | `ui/section.tsx` with `title`, `description`, `action`, `id`, consistent spacing and arrival motion | P1 | `SectionHeader.tsx` → replace; all sections |
| P1-16 | **Badge variants** (`neutral`, `accent`, `outline`, `warn`, `danger`, `info`, `inverse`) | Ad-hoc chip classes repeated (`h-5 rounded-full bg-secondary px-2 text-[11px]` in timeline, walkthrough, navigator, blog) | extend `ui/Badge.tsx` (your edits started this) and use everywhere | P1 | `ui/Badge.tsx`, timeline, walkthrough, navigator, ProjectCard |
| P2-17 | **Collapsible** (grid-rows height, exit at 70%) | Duplicated in `ui/timeline-01.tsx` and `SystemWalkthrough.tsx` | `ui/collapsible.tsx` (trigger + panel, `aria-expanded`/`controls` wired) | P2 | both files |
| P2-18 | **Tabs vs SegmentedControl** | `ui/Tabs.tsx` (Radix) now unused; `segmented-control.tsx` exposes tab semantics | Keep one: `Tabs` with `variant="segmented" | "line"` (RR has both), delete the other | P2 | `ui/Tabs.tsx`, `ui/segmented-control.tsx` |
| P2-19 | **EmptyState / ErrorState** | GitHub section silently disappears on fetch failure; stats dialog shows zeros; blog search has its own empty UI | `ui/empty-state.tsx` (22 px Newsreader headline, 14 px body, one action) per RR | P2 | `GitHubActivitySection.tsx`, `VisitStats.tsx`, `BlogIndex.tsx`, 404 |
| P2-20 | **Toasts** | Sonner top-right, default styling | RR: one at a time, bottom-centre, ink background, 6 s, optional Undo | P2 | `Providers.tsx` |
| P3-21 | **`data-slot` on primitives** | 2 uses | Add `data-slot` to every `ui/*` root (RR convention; styling hooks and stable test selectors) | P3 | `src/components/ui/*` |

---

## 4. Motion, scroll and transitions

**P0-22 · `POP_CLASS` uses a Tailwind 4 variant from an unscanned folder**
- Current: `src/lib/motion.ts` exports `POP_CLASS = "starting:scale-90 starting:opacity-0 …"`. Tailwind 3 has no `starting:` variant, and `src/lib/**` is not in `tailwind.config.ts` `content`, so none of these classes would be generated. Unused today, so latent.
- Proposed: implement the pop as a keyframe (`@keyframes pop-in` from `scale(.9)`/opacity 0) exposed as a class in `globals.css`, or add a plugin `addVariant("starting", "@starting-style")` and add `./src/lib/**/*.ts` to `content`.
- Files: `src/lib/motion.ts`, `tailwind.config.ts`, `globals.css`.

**P1-23 · One reduced-motion switch**
- Current: 12 components check `usePrefersReducedMotion`, 1 uses `useReducedMotion`; CSS has a global rule and 1 ms tokens.
- RR: `MotionConfig reducedMotion="user"` + duration tokens to 1 ms; status spinners keep turning.
- Proposed: global `MotionConfig` (see P1-3); remove per-component branches unless they change *content* (e.g. skip the hero swipe-card shuffle).
- Files: `Providers.tsx` and the 13 components.

**P2-24 · Arrival motion: one recipe**
- Current: several entrance styles coexist (`sectionAnim` 12 px rise, CharacterReveal per-letter, Timeline/Stats variants, SectionHeader rise, tile-pop, framer springs).
- RR: "Something entering from nothing: a 4 px rise and fade over D2", with `stagger(index)` of 30 ms capped at 150 ms (your `motion.ts` now has `stagger`).
- Proposed: standardise on one `arrive` keyframe (4–8 px, D2/D3, `--ease`) + `stagger()`; reserve bigger motion for the hero only.
- Files: `HomePageClient.tsx`, `StatsOverview.tsx`, `CoreSkillsExpertiseSection.tsx`, `SectionHeader.tsx`, `CharacterReveal.tsx`.

**P3-25 · Scroll-linked moments, adapted (not RR's pinned scenes)**
- RR: pinned `100svh` scenes with progress written to `--p` by one rAF-throttled listener; CSS derives motion; React only hears coarse steps; reduced motion fixes scenes at their end state.
- Portfolio adaptation (pick at most two):
  1. Footer wordmark rises from 60% as the footer enters (RR's exact treatment, decorative, `aria-hidden`).
  2. A thin reading-progress bar on blog articles (`--p` from one listener).
  3. Architecture walkthrough "auto-advance on scroll" mode (optional; buttons remain).
- Files: `Footer.tsx`, `src/app/blog/[slug]/page.tsx`, `src/lib/scroll-progress.ts` (new).

**P3-26 · Theme cord discoverability**
- RR: their pull-cord sways every 7 s until first activated; toggles 170 ms into the pull; 450 ms spring.
- Proposed: add a single, subtle sway hint (off with reduced motion, stops forever after first use via `localStorage`).
- Files: `ui/light-pull-theme-switcher.tsx`.

**P3-27 · Shared-element page transitions**
- Proposed: project card → case-study hero using the View Transitions API (`view-transition-name` on the image), as an enhancement where supported.
- Files: `ProjectCard.tsx`, `src/app/projects/[slug]/page.tsx`.

---

## 5. Accessibility (target WCAG 2.2 AA, per RR)

| # | Issue | RR rule | Fix | Priority | Files |
|---|---|---|---|---|---|
| P1-28 | Hero name split into per-letter spans with no accessible name (`CharacterReveal`) | "Animated character treatments expose the complete string once to assistive technology." | `aria-label={text}` on the wrapper, `aria-hidden` on the letter spans | P1 | `CharacterReveal.tsx` |
| P1-29 | Header `<nav>` has no label; active link has only a visual underline | Landmarks + state not by colour alone | `aria-label="Primary"`, `aria-current="page"` on the active link | P1 | `Header.tsx` |
| P1-30 | Small controls (32 px icon buttons, 28 px chips, rail stops) on touch | 24 px pointer, 44 px touch targets | apply `touch-target` (now in `globals.css`) via the IconButton primitive and chips | P1 | walkthrough, navigator, timeline, header |
| P2-31 | Dialogs: visitor stats has its own focus trap; chat panel and skill dialogs vary | Trap focus, Escape closes top layer, return focus to trigger | one `Dialog/Sheet` primitive (Radix dialog is already present in `ui/dialog.tsx`) used by stats + chat | P2 | `VisitStats.tsx`, `ChatPanel.tsx`, `CoreSkillsExpertiseSection.tsx` |
| P2-32 | Live regions | Polite for routine, assertive only for errors | audit `aria-live` (walkthrough counter is polite ✓); contact form errors assertive; toasts polite | P2 | `ContactForm.tsx`, `Providers.tsx` |
| P2-33 | Colour-only signals in charts/graph | Pair colour with text | skill graph categories already labelled; ensure legend text in Graph view and stats chart | P2 | `SkillDependenciesGraph.tsx`, `advanced-stats.tsx` |
| P3-34 | Automated a11y checks | — | add `@axe-core/playwright` to the e2e suite for `/`, `/projects`, `/blog`, `/contact` | P3 | `e2e/a11y.spec.ts` |

---

## 6. SEO and content delivery

| # | Current | RR pattern | Proposed | Priority | Files |
|---|---|---|---|---|---|
| P1-35 | One static `/og-image.png` for every page | Per-page metadata and structured data from the server | `opengraph-image.tsx` (next/og) for `/projects/[slug]` and `/blog/[slug]`: title, metric, site palette, Newsreader | P1 | `src/app/projects/[slug]/opengraph-image.tsx`, `src/app/blog/[slug]/opengraph-image.tsx` |
| P2-36 | Home copy rendered by a client component | "Keep headings and body copy in the initial HTML" | covered by P1-5 (server sections); verify with `curl` that section text is in HTML | P2 | `HomePageClient.tsx` |
| P2-37 | Sitemap has no `lastModified` for projects | — | add a `updated` field to `projects.json` and emit it | P2 | `src/app/sitemap.ts`, `src/data/projects.json` |
| P3-38 | No `CreativeWork`/`TechArticle` JSON-LD on case studies | Structured data per page type | add `TechArticle` (headline, about, author) to case-study pages | P3 | `src/app/projects/[slug]/page.tsx` |

Theme: RR stores `light | dark | system` with **system as the default** and an inline pre-paint script. You default to dark (`Providers.tsx`). Product decision; recommended: default `system`, keep the toggle (P3).

---

## 7. Technical debt and unnecessary complexity

**P1-39 · Delete unused components (never imported):** `404-page-not-found-demo`, `AlertDialog`, `BlogSection`, `ChatAvatar`, `CurrentlyBuildingSection`, `FloatingDots`, `HeroTechBadges`, `LinkWithIcon`, `MDXContent`, `MotionButton`, `Tabs` (after P2-18), `ViewCounter`, `WhatIDoGrid`, `stagger-testimonials-demo`. Also check `ui/switch.tsx` and `scroll-activity.ts` (only cloudscape uses it now). Add **knip** (RR uses it) to keep it that way.

**P1-40 · Types:** 45 `any`, 7 `eslint-disable`, 4 `console.log` (`ChatPanel`, terminal, stats, api routes). Type the chat message/action payloads (`ChatActionCard.tsx`, `api/chat/route.ts`) — the AI action protocol is the riskiest untyped surface.

**P2-41 · `transition-all` (34):** replace with explicit property lists (`transition-[background-color,border-color,color,box-shadow]`), which avoids animating layout and conflicts with framer (the root cause of earlier jitter).

**P2-42 · Dynamic Tailwind class strings:** audit for `${…}`-built class names (the old timeline had `hover:bg-${colors.from}/20`, which never compiles). Grep: `className={\`[^\`]*\$\{`.

---

## 8. Engineering workflow (RR has these; you have none)

| # | Proposed | Benefit | Priority | Files |
|---|---|---|---|---|
| P1-43 | GitHub Actions CI: `npm ci`, `tsc --noEmit`, `next lint`, `npm test`, `next build`, Playwright e2e against `next start` | catches regressions before they reach master | P1 | `.github/workflows/ci.yml` |
| P2-44 | Pre-commit hook (lefthook or simple-git-hooks): typecheck + lint changed files; block merge-conflict markers | fast local feedback | P2 | `lefthook.yml`, `package.json` |
| P2-45 | Unit tests for other pure logic (blog helpers, skill-graph `routeTo`, seo, terminal command parser) | the terminal parser and route maths are easy to break silently | P2 | `src/lib/*.test.ts`, `InteractiveTerminal` (extract parser to `src/lib/terminal.ts`) |
| P3-46 | Lighthouse CI budget (LCP < 2.5 s, TBT < 200 ms, CLS < 0.1 on `/`) | keeps performance from regressing | P3 | `.github/workflows/lhci.yml` |

---

## 9. Implementation blueprint (phased)

**Phase 1 — Fast, high-value, low-risk (½–1 day)**
1. P0-1 map CSS into the map component.
2. P0-22 fix `POP_CLASS` (keyframe or variant + content glob).
3. P1-28 / P1-29 accessible hero name, nav label, `aria-current`.
4. P1-39 delete unused components; add knip.
5. P1-43 CI workflow (typecheck, lint, unit, build, e2e).
Verification: build + all tests; `curl /` to confirm no map CSS on `/blog`.

**Phase 2 — Performance (1–2 days)**
1. P0-2 static map placeholder, live map on interaction/idle.
2. P1-3 `LazyMotion` + `MotionConfig`; `motion` → `m`.
3. P1-4 `LazySection` + dynamic imports for terminal, skyline, testimonials, walkthrough, resume.
4. P2-6 resize hero photos.
Verification: compare `next build` sizes before/after; Lighthouse mobile on `/` (expect clear LCP/TBT gains); e2e still green.

**Phase 3 — Design system consolidation (2–3 days)**
1. P1-11 type scale tokens; P1-9 palette → tokens (+ lint guard); P1-10 accent discipline.
2. Primitives: P1-14 IconButton, P1-15 Section, P1-16 Badge variants, P2-17 Collapsible, P2-18 one Tabs, P2-19 EmptyState, P2-20 toasts.
3. P2-12 icon consolidation (subset build script; remove react-icons).
4. P2-41 `transition-all` cleanup; P2-24 one arrival recipe; P2-7 calm skeletons.
Verification: visual pass in light/dark at 375/768/1280; e2e; no new palette classes (guard test).

**Phase 4 — Architecture & SEO (2 days)**
1. P1-5 server-rendered home with client islands.
2. P1-35 per-page OG images; P2-37 sitemap dates; P3-38 TechArticle JSON-LD.
3. P2-31 one dialog/sheet primitive for stats and chat.
4. P1-40 type the chat action protocol.
Verification: HTML contains section copy; Rich Results test for JSON-LD; OG preview for one project and one post.

**Phase 5 — Delight (optional, 1 day)**
P3-25 footer wordmark rise + article progress bar, P3-26 cord sway hint, P3-27 shared-element transitions, P3-34 axe checks, P3-46 Lighthouse budget.

### Progress

**Phase 1, done 2026-10-07**
- P0-1: MapLibre CSS moved from `layout.tsx` into `ui/expand-map.tsx`.
- P0-22: `POP_CLASS` is now `"pop-in"`, a keyframe utility in `globals.css`; `./src/lib/**` added to Tailwind `content`.
- P1-28 / P1-29: hero name read once (sr-only string, letters `aria-hidden` from a pseudo-element); `Primary`/`Mobile` nav landmarks; `aria-current`; menu button `aria-expanded`/`aria-controls`.
- P1-39: 15 unused components deleted (the 14 listed + `ui/switch.tsx`) and their now-orphaned deps `@radix-ui/react-alert-dialog`, `@radix-ui/react-switch`, `@radix-ui/react-tabs`. Knip not added: Windows Application Control blocks its native resolver, and its WASI fallback cannot resolve paths on this machine.
- P1-43 CI: dropped by decision (Vercel's build already typechecks and lints; tests are run locally).
- Extra, user-reported bug: Hanken Grotesk and Newsreader self-hosted (`next/font/local`, `src/fonts/`), fixing Turbopack's "Can't resolve '@vercel/turbopack-next/internal/font/google/font'" after a slow Google Fonts fetch.
- Measured (`next build`): render-blocking CSS per route 210.9 KB → 134.5 KB raw (35.1 → 24.0 KB gzip). JS unchanged (home 435 kB first load, as expected for this phase).
- Verified: typecheck, lint, 13 unit tests, 12 e2e tests (4 new in `e2e/shell.spec.ts`), production build, light and dark at 375 px.

**Phase 2, done 2026-10-07**
- P0-2: `HeroMap` static picture (theme-matched WebP via CSS background), live map on idle/first pointer while visible, crossfade over D3. Fixed a pre-existing race that could create two maps (async import resolving after cleanup).
- P1-3: `LazyMotion` (async `domMax`, `strict`) + `MotionConfig reducedMotion="user"`; 18 files `motion` → `m`; `initial={false}` on 6 resting-state elements (5 in `AvailableForWorkBadge`, 1 in `SwipeCards`; not on the theme cord, where it caused a hydration mismatch). Hero greeting reveal moved to CSS.
- P1-4: `LazyMount` + `next/dynamic` for the terminal and skyline; `InteractiveResume` dynamic. Walkthrough and testimonials deliberately stay server-rendered (their text is content; see P2-36).
- P2-6: hero photos 4.4 MB → 1.9 MB (1600 px long edge).
- Measured (median of 5 throttled mobile runs): FCP 2,796 → 2,168 ms, LCP 3,808 → 2,800 ms, TBT 3,563 → 2,235 ms, CLS 0.013 → 0.013; home first-load JS 435 → 399 kB.
- Verified: typecheck, lint, 13 unit, 20 e2e (8 new in `e2e/loading.spec.ts`), production build, light/dark, 375 px and desktop, recruiter view.

**Phase 3, done 2026-10-07**
- P1-11: type scale tokens (display … caption + `micro`); 131 arbitrary pixel sizes replaced.
- P1-9: ~250 raw palette classes mapped to semantic tokens (accent-text/primary, danger, warn, info) plus new `info` default and `term-*` terminal tokens; chat cards were unreadable in light mode before (emerald-300/400 text on a light panel). Brand/data hex colours kept.
- P1-10: stat cards and project categories neutral; decorative eyebrows and icons in ink; decorative pings and skeleton pulses removed (P2-7); "Book a call" secondary, "Download Resume" the one filled CTA.
- Primitives: P1-14 `IconButton`, P1-15 `SectionHeader` (all 14 sections), P1-16 Badge fixed (its `size-3!`/`text-[14px]!` were Tailwind 4 syntax, never generated) and adopted for project tags, P2-17 `CollapsiblePanel` (closed content now leaves the tab order), P2-18 settled in Phase 1, P2-19 `EmptyState` (blog search, GitHub fetch failure, stats fetch failure), P2-20 one ink toaster.
- P2-12: `@radix-ui/react-icons` removed; 28 files' UI-chrome Lucide icons → Material `Icon`; rule: Material for chrome, Lucide for missing domain glyphs. Also deleted unused `Counter.tsx`, `ui/select.tsx` (+ `@radix-ui/react-select`).
- P2-41: all 32 `transition-all` replaced (chat window keeps an explicit width/height morph). P2-24: one arrival recipe (`ARRIVE`/`ARRIVED`/`ARRIVE_TRANSITION`/`staggerDelay` in `src/lib/motion.ts`).
- Guard: `src/lib/design-guard.test.ts` (4 checks).
- Verified: typecheck, lint, 17 unit, 20 e2e, light/dark at 375/768/1280, production build.
- Measured (same lab method as Phase 2): FCP 2,132 ms, LCP 2,964 ms, TBT 2,124 ms, CLS 0.013, home first-load JS 399 kB: neutral (LCP within run-to-run noise). Render-blocking CSS 134.5 → 124.7 KB raw (24.0 → 22.7 KB gzip).

**Phase 4, done 2026-10-08**
- P1-5: home page is a server component (`components/home/HomePage.tsx`) with client islands (`home/islands.tsx`); `HomePageClient.tsx` removed. Finding: all home copy was already in the server HTML (client components are SSR'd), so P2-36 was already met; the gain is less JS/hydration. Real SEO bug fixed on the way: `Projects` rendered placeholder boxes until mount, so no project card was in the HTML (and the home page jumped from four boxes and a filter row to two cards). Project data is now parsed on the server and passed trimmed (`CardProject`).
- Also fixed: "Download Resume" was a `<button>` inside `<a>` (invalid nesting); now one link styled as the button.
- P1-35: per-page share cards for case studies and articles (`next/og`, static). P2-37: optional `updated` → sitemap `lastModified` (no dates invented). P3-38: `TechArticle` JSON-LD.
- P2-31: visitor stats on the shared Radix dialog (hand-written focus trap removed). The chat stays a non-modal floating panel by design.
- P1-40: `src/lib/chat-actions.ts` types and validates the AI action protocol; fixed an open navigation hole (`//host` passed the old `startsWith("/")` check and `router.push` left the site). Chat route input typed (`unknown` → `ChatTurn[]`).
- Share cards run on the edge runtime (render on first request, then cached): the Node runtime of the `next/og` bundled with Next 14 cannot load its own assets on Windows, which failed local builds.
- The GitHub calendar is provided once through `ContributionsContext`; passing it to two islands had serialized the 366-day array twice.
- Measured: home first-load JS 399 → 397 kB (page chunk 36.8 → 31.6 kB), `/projects` 326 → 293 kB. Home HTML 255 → 313 KB raw (42 KB gzip): the server-component payload. Lab timings were inconclusive: four runs gave TBT 1.7 / 5.5 / 3.6 / 3.5 s and FCP 2.6–2.9 s while the machine was under heavy unrelated browser load, a spread larger than any effect of this phase. Re-measure on an idle machine before drawing conclusions.
- Verified: typecheck, lint, 23 unit (6 new in `chat-actions.test.ts`), 24 e2e (4 new in `e2e/seo.spec.ts`), production build, both share cards rendered and checked visually, home in the browser.
- Not done: default theme stays dark and the architecture content is unchanged (open decisions, not engineering calls).

**Phase 5, done 2026-10-08**
- P3-25: footer wordmark rise and article reading-progress bar on one shared scroll listener (`src/lib/scroll-progress.ts`).
- P3-26: theme-cord sway hint until first use.
- P3-34: axe-core checks (`e2e/a11y.spec.ts`, 7 routes × 2 themes). Found and fixed: unnamed chat bubble button (critical, every page), heat-map legend targets under 24 px, keyboard-unreachable scrolling code blocks and Cal.com container, low contrast on the `$ current-stack` label, footer status line and the highlighted testimonial's initials. All 14 now pass with no minor findings either.
- P3-46: no CI by choice, so a local `npm run perf:budget` with `perf-budget.json`.
- P3-27 (shared-element page transitions) not done: Next 14's App Router has no native support, and a custom startViewTransition layer would fight the existing page transition, risking the flicker the site was tuned to avoid.
- Measurement fixed: TBT is now reported until load and over the 8 s window separately; side-by-side with the pre-audit build: LCP −46%, TBT until load −52%, FCP −15% (table in PERFORMANCE_AND_SEO.md).

**Backlog closed 2026-10-08 ("Phase 6")**
- P2-32: live regions were already right (field errors via `aria-describedby`, form alert/status); chat errors now `role="alert"`.
- P2-33: the skill graph pairs every colour with a text label (already met). P2-42: no dynamically built Tailwind classes (already met).
- P2-45: `src/lib/skill-graph.test.ts` (6 tests over the real graph data); Vitest now resolves the `@/` alias.
- P3-21: `data-slot` on primitive roots.
- Not done by choice: P2-44 git hooks (would add a dependency for local-only checks; say if you want them), P1-23 removing per-component reduced-motion branches (they change content, not just motion, so they stay).

**Map data credit, added 2026-10-08**
- The hero map showed no attribution (`attributionControl: false`), which OpenStreetMap’s ODbL and OpenFreeMap require, including for the static map picture. `HeroMap.tsx` now has a compact ⓘ (`<details>`) in the top-left that opens to “OpenFreeMap © OpenMapTiles Data from OpenStreetMap” (OpenFreeMap’s own attribution string), covering both the static picture and the live map. Tested in `e2e/loading.spec.ts`; axe clean.

**Terminal redesign, 2026-10-08**
- From a reference scripted terminal component, adapted rather than copied: one global macOS-style window (header icon button, `` Ctrl+` ``, home launcher card, chat `open_terminal` action) with working traffic lights (red hides, yellow minimizes to a chip, green full screen), a desktop window and a phone bottom sheet. Replaced `InteractiveTerminal.tsx`; the home `#terminal` section is now a launcher card.
- The shell is a pure, tested engine (`src/lib/terminal/`): virtual filesystem over the portfolio data, Tab completion, history, `&&` / `;` / pipes, aliases, "did you mean", `neofetch`, `grep -r`, and simulated tools built from the case studies. The old canned guidance for terraform, kubectl, aws, gh, docker and git (generic demo data) became honest simulations: the real error where there is no cluster, credentials or daemon, with a pointer to the matching case study.
- Drift guard: `help` is generated from the command registry and a test checks it.
- Chat: the old `scroll_to terminal` would only have scrolled to the launcher card, so `open_terminal` is a new validated action.

### Open decisions for you
- Default theme: keep **dark** or follow **system** (RR default)?
- Map: static image + live-on-interaction (recommended), or keep live map but defer to idle?
- Which one primary CTA in the hero: "Book a call" or "Download resume"?
- Architecture content: ingress config shows AWS Transfer Family, case study says EC2 SFTP — which is accurate?
