# Design System & UI Specification

Enterprise-grade design system implemented across the Sahil Bansal Portfolio, adapted and refined from [Reactive Resume](https://github.com/AmruthPillai/Reactive-Resume) (MIT License) with Big MNC product design standards.

---

## 1. Design Philosophy: Desk & Paper

The visual language follows the **Desk & Paper** metaphor:
- **Warm paper/ink neutrals**: High-contrast, glare-free readability without clinical sterile blacks or bleached whites.
- **Single accent, used sparingly**: Lush Forest green (`--primary`, `#2E6F40` light / `#6FC082` dark). Reserved for the primary action, selection, progress and success (Reactive Resume principle 2). Decoration, eyebrows and icons use ink (`text-muted-foreground`), not accent.
- **Elevation through soft shadows**: Subtle, natural drop shadows (`shadow-e1`, `shadow-e2`, `shadow-page`) instead of heavy artificial borders.
- **Zero-flicker architecture**: Transition suppression on theme toggle, no full-screen canvas rebuilds, and CSS-driven transform rendering.

---

## 2. Color Palette & Semantic Tokens

### Color Tokens (CSS Variables in `src/app/globals.css`)

| Token | Light Mode (Desk) | Dark Mode (Paper Dark) | Purpose |
|---|---|---|---|
| `--background` | `hsl(48 26.3% 96.3%)` (`#F8F7F3` Desk) | `hsl(45 14.3% 5.5%)` (`#100F0C` Ink) | Page root surface |
| `--foreground` | `hsl(51.4 14.3% 9.6%)` (`#1C1B15` Ink) | `hsl(45 11.1% 92.9%)` (`#EFEEEB` Paper) | Primary typography |
| `--card` | `hsl(30 50% 99.2%)` (`#FEFDFC` Surface) | `hsl(45 9.5% 8.2%)` (`#171613` Raised) | Container surfaces |
| `--border` | `hsl(48 7.2% 86.5%)` (`#DFDEDA` Line) | `hsl(48 6% 16.3%)` (`#2C2B27` Line) | Dividers & containment |
| `--primary` | `hsl(136.6 41.4% 30.8%)` (`#2E6F40` Lush Forest) | `hsl(134.1 39.1% 59.4%)` (`#6FC082` Reactive Resume) | Brand identity, key actions, active cards |
| `--accent-soft` | `hsl(136.3 100% 90.6%)` (`#CFFFDC` Soft Mint) | `hsl(133.3 34.2% 15.5%)` (`#1A3520` RR Dark Green) | Soft badges, filter pills, hover fills |
| `--accent-text` | `hsl(137.5 45% 20%)` (`#1C482A` Dark Forest) | `hsl(132.3 48.3% 70.4%)` (`#8FD89E` RR Green Text) | High-contrast text on soft pill surfaces |
| `--forest-deep` | `hsl(137.5 24.5% 19.2%)` (`#253D2C` Deep Pine) | `hsl(133.3 34.2% 15.5%)` (`#1A3520` RR Dark Green) | Deep forest depth, elevated dark surfaces |
| `--accent-card-bg` | `hsl(136.6 41.4% 30.8%)` (`#2E6F40` Deep Forest) | `hsl(133.3 34.2% 15.5%)` (`#1A3520` RR Dark Green) | Featured card container background |
| `--accent-card-fg` | `hsl(135 100% 98.2%)` (`#F7FCF8` Crisp White) | `hsl(45 11.1% 94%)` (`#F2F1EE` Light Ink) | Featured card primary text (WCAG AAA) |
| `--accent-card-border` | `hsl(136.6 41.4% 38%)` (`#3A834F`) | `hsl(134.1 39.1% 32%)` (`#2B5735` Subtle Green) | Featured card outline & corner line |
| `--accent-card-muted` | `hsl(136 60% 88%)` | `hsl(132.3 48.3% 70.4%)` (`#8FD89E` RR Green Text) | Featured card secondary subtitles |
| `--ring` | `hsl(136.6 41.4% 30.8%)` | `hsl(134.1 39.1% 59.4%)` (`#6FC082` Reactive Resume) | Universal accessible focus outline |

### Semantic Feedback Tokens

| Semantic Role | Token | Soft Surface | Contrast Text |
|---|---|---|---|
| **Success / Primary** | `hsl(var(--primary))` | `hsl(var(--accent-soft))` | `hsl(var(--accent-text))` |
| **Warning / Caution** | `hsl(var(--warn))` | `hsl(var(--warn-soft))` | `hsl(var(--warn-text))` |
| **Danger / Error** | `hsl(var(--danger))` | `hsl(var(--danger-soft))` | `hsl(var(--danger-text))` |
| **Informational** | `hsl(var(--info))` | `hsl(var(--info-soft))` | `hsl(var(--info-text))` |

Tint recipe on a surface: `bg-primary/10 text-accent-text border-primary/30` (or `bg-danger/10 text-danger-text`, `bg-warn/15 text-warn-text`, `bg-info/10 text-info-text`). Every token switches with the theme, so no `dark:` override is needed.

### Terminal / code surfaces (`term-*`)

Always dark in both themes, in the dark theme's warm inks: `bg-term` (page), `bg-term-chrome` (title and input bars), `bg-term-key` (chips), `border-term-line`, `text-term-fg`, `text-term-fg-2`, `text-term-muted`, `text-term-accent` (prompt, success), `text-term-warn`, `text-term-info` (directories, paths, links), `text-term-error`. Used by the terminal window and the case-study Mermaid source block.

### Terminal window (`src/components/terminal/`)

A macOS Terminal-style window, adapted from the reference component rather than copied: no glow, noise or backdrop blur (full-surface blur and filters were removed from this site for smoothness), no scripted Pause/Replay (it is an interactive shell), no sound sprite. Kept from the reference: syntax-coloured command echo, tone-coloured output, spinner, paced output reveal and the typed intro.

| Aspect | Spec |
|---|---|
| Open | Rises from below the screen: `y 104% → 0`, scale .985 → 1, 420 ms `EASE_OUT_STRONG`. Close is quicker (240 ms) |
| Minimize (yellow) | Folds toward the bottom centre (`y 34%`, scale .16, 400 ms `EASE_MOVE`); a "terminal" chip with the three dots fades in where it went. Click the chip, the header icon or `` Ctrl+` `` to restore |
| Full screen (green) | Grows to the viewport (desktop: 12 px inset; phone: edge to edge) over D3 on the shared ease, animating width, height, bottom and radius only, never `transition-all`. `aria-pressed` reflects it. Double-clicking the title bar does the same |
| Close (red) | Hides; the session (scrollback, history, directory) stays until the page is left; focus returns to the header button |
| Traffic lights | macOS colours (literal on purpose, like brand colours), each dot in a 24 px button (WCAG 2.2 target size); glyphs on hover or focus; dots go grey when the window is not focused, like macOS |
| Desktop | `min(60rem, 100vw − 2rem)` × `min(34rem, 72dvh)`, 16 px above the bottom, radius 12 px |
| Phone | Bottom sheet: full width, `min(78dvh, 40rem)`, top radius 16 px, a scrim (tap = minimize), follows the on-screen keyboard through `visualViewport` (`--kb`). The prompt is not focused on open, so the keyboard does not cover the sheet. Text is 14 px, the input 16 px (stops iOS zooming on focus) |
| Keyboard | `` Ctrl+` `` toggle · `Esc` close · `Enter` run · `↑ ↓` history · `Tab` complete (twice lists choices) · `Ctrl+L` clear · `Ctrl+C` cancel · `Ctrl+U` clear line · any key skips the typed intro |
| Semantics | `role="dialog"` (non-modal) named "Terminal"; output is `role="log"`; the typed intro is `aria-hidden`; quick-command chips are a labelled group; reduced motion: no slide, intro and output instant, cursor static |
| Z-order | Window and chip `z-[900]`, scrim 890: above the page and chat, below dialogs (1000+) |

### Colour rules (enforced by `src/lib/design-guard.test.ts`)

- No raw Tailwind palette classes (`text-emerald-500`, `bg-amber-500/10`, …). Use the tokens above.
- Allowed: `white`/`black` (scrims, logo plates, photo frames) and hex values that are brand or data colour: LinkedIn/Medium buttons, tool logos, certification issuers, skill-category colours, canvas palettes.
- Status dots are still. Only live status animates (visitor stats "Live", sending, streaming cursor).

---

## 3. Typography Hierarchy

Adapted from Reactive Resume with balanced layout rules:
- **UI & Body**: `Hanken Grotesk` (clean geometric sans with tabular figure support).
- **Display Headings**: `Newsreader` (editorial serif for section headers, case study narratives, and pull quotes).
- **Monospace**: the system monospace stack (`font-mono`; no web font is loaded) for code, terminal commands, metrics and timestamps.

### Type scale (`fontSize` in `tailwind.config.ts`, from Reactive Resume's DESIGN.md)

| Token | Size / line | Use |
|---|---|---|
| `text-display` | 44/48 | Hero-scale display (Newsreader) |
| `text-title` | 30/36 | Section titles from `sm` (`SectionHeader`: `text-2xl sm:text-title`) |
| `text-sheet-title` | 22/28 | Dialog and empty-state headlines (Newsreader) |
| `text-heading` | 20/28 | Card titles |
| `text-section-heading` | 17/24 | Sub-headings inside sections |
| `text-label` | 15/22 | Prominent labels |
| `text-body` | 15/24 | Reading text |
| `text-ui` | 14/20 | Controls and UI copy (same as `text-sm`) |
| `text-small` | 13/18 | Secondary text |
| `text-caption` | 12/16 | Captions, meta |
| `text-micro` | 11/14 | This site's addition: dense chips and mono eyebrows (was a mix of 10 and 11 px) |

No arbitrary pixel font sizes (`text-[13px]`); the design guard fails on them. Newsreader is for display sizes only, never small functional text.
- **Text Wrapping**: `text-wrap: balance` on `h1-h3` prevents typographic widows; `text-wrap: pretty` on paragraphs prevents awkward orphan words.

---

## 4. Motion System & Physics Tokens

Configured in `src/lib/motion.ts` and `tailwind.config.ts`:

| Token | Value | Application |
|---|---|---|
| `D1` | `0.12s` (120ms) | Micro-interactions (hover color, button press, tooltips) |
| `D2` | `0.20s` (200ms) | Standard transitions (card lift, tab highlight slide, dropdown) |
| `D3` | `0.32s` (320ms) | Structural reveals (modal open, drawer slide, page enter) |
| `EXIT` | `0.7` multiplier | Outgoing transitions finish 30% faster than incoming |
| `EASE` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Reactive Resume default natural ease |
| `EASE_OUT_STRONG` | `cubic-bezier(0.23, 1, 0.32, 1)` | Elements settling firmly (drawers, reveals) |
| `EASE_MOVE` | `cubic-bezier(0.77, 0, 0.175, 1)` | On-screen movement (sliding indicators, reorders) |
| `TAB_SPRING` | `{ type: "spring", duration: 0.4, bounce: 0.3 }` | Active indicators and tabs (header underline, segmented pill); interruptible |
| `METRIC_SPRING` | `{ visualDuration: 0.8, bounce: 0 }` | Metric counters and dials |
| `stagger(i)` | `--stagger: min(i, 5) × 30ms` | First appearance of a list; capped at 150 ms |
| `POP_CLASS` | `"pop-in"` → `@keyframes pop-in` (scale .9 + fade, `var(--d1)`, `var(--ease)`) in `globals.css` | An icon or status popping into place; re-key the element to replay. A keyframe because Tailwind 3 has no `starting:` variant |

### framer-motion setup
- `Providers.tsx` wraps the app in `<LazyMotion features={loadMotionFeatures} strict>` and `<MotionConfig reducedMotion="user">`. Use `m.div`, `m.span`, `m.create(Link)`; never `motion.*` (strict mode throws).
- Features (`domMax`, from `src/lib/motion-features.ts`) load in their own chunk after first paint. If an element's resting state comes only from `animate` (e.g. a hidden alternate label), add `initial={false}` so the server HTML renders that state.
- With `reducedMotion="user"`, framer skips transform and layout animations for visitors who prefer reduced motion; opacity fades still run.

### Scroll-linked moments (Phase 5)
- `src/lib/scroll-progress.ts`: one passive scroll/resize listener for the page, one update per frame, writes `--p` (0…1) on each subscriber; CSS derives the motion. React never re-renders on scroll.
- Footer wordmark (`.wordmark-rise`): rises from 60% below its slot as the footer enters. Reduced motion: shown in place.
- Article reading progress (`components/blog/ReadingProgress.tsx`): a 2 px accent rule under the header, `scaleX(var(--p))`. Progress is one of the accent's three jobs.
- Theme cord hint: sways (±3.5°, 1.6 s) every 7 s until the switch is first used, remembered in `localStorage` (`theme-cord-used`); paused while hidden, hovered or held; never under reduced motion.

### Accessibility: Reduced Motion
Under `@media (prefers-reduced-motion: reduce)`:
- Transition and animation durations collapse to `0.01ms`, and `--d1`/`--d2`/`--d3` become `1ms`.
- **Exception**: `.animate-spin` maintains a gentle spin so loading spinners do not appear hung or broken.

---

## 5. Micro-Interactions & Component Standards

### `Swap` Component (`src/components/ui/swap.tsx`)
Eliminates layout shifts and jitter during async state transitions (e.g. Copy Link -> "Copied!", Submit -> "Submitting..."):
- Uses CSS Grid `grid-template: "stack"` where all states share identical spatial coordinates.
- Applies subtle scale (`0.92 -> 1.0`) and blur (`2px -> 0px`) animations on enter/exit.

### `Button` (`src/components/ui/Button.tsx`)
- Includes `.touch-target` utility ensuring a minimum 44×44px touch area on touch screens without expanding desktop button padding.
- Micro press feedback: `active:scale-[0.98]`.
- Built-in `loading` prop with accessible spinner and `aria-busy="true"`.
- Safe Radix UI `Slot` / `asChild` composition without multi-child breakage.

### `data-slot` (Phase 6)
Primitive roots carry `data-slot` (`button`, `badge`, `card`, `card-header` …, `input`, `textarea`, `skeleton`, `section-header`, `icon-button`, `collapsible-panel`, `empty-state`): stable hooks for styling and tests that do not depend on class names.

### Shared primitives (Phase 3)

| Primitive | File | Use it for |
|---|---|---|
| `SectionHeader` | `ui/section-header.tsx` | Every section introduction: Newsreader title, one-line description, optional mono `eyebrow` and right-aligned `action`. Static (server-renderable); the section owns the arrival motion |
| `IconButton` | `ui/icon-button.tsx` | Icon-only buttons. `label` is required (accessible name + tooltip); `ghost`/`outline`; `sm` 28, `md` 32, `lg` 36 px; 44 px touch target |
| `CollapsiblePanel` + `CollapsibleChevron` | `ui/collapsible.tsx` | Show-more panels. Grid-rows height animation, opens over D2, closes over D2 × 0.7; `visibility` in the transition takes closed content out of the tab order. Caller's button carries `aria-expanded`/`aria-controls` |
| `EmptyState` | `ui/empty-state.tsx` | No results or failed data: 22 px Newsreader headline, one or two sentences, one action. Used by blog search, the GitHub section and visitor stats |
| `Toaster` | `ui/Sonner.tsx` | The only toaster: bottom-centre, one at a time, 6 s, ink surface (foreground token), polite live region |
| `SegmentedControl` | `ui/segmented-control.tsx` | The one tabs pattern (the unused Radix `Tabs` was deleted in Phase 1) |

### `Badge` (`src/components/ui/Badge.tsx`)
Semantic variants matching MNC design guidelines:
- `neutral`: Secondary grey tag (project categories and tags).
- `accent`: Mint surface, forest text.
- `solid`: Inverted background for highlighted counters.
- `warn`: Amber warning pill for deprecated items or alerts.
- `danger`: Red pill for production incident tags or failures.
- `info`: Blue pill for external links and documentation references.

### Inputs & Forms (`src/components/ui/Input.tsx`, `Textarea.tsx`, `ContactForm.tsx`)
- Universal focus-visible ring: `outline: 2px solid hsl(var(--ring))` with `outline-offset: 2px`.
- Mobile iOS auto-zoom prevention: Input font sizes are capped at `max(16px, 1rem)` on coarse pointer devices.
- Coarse pointer heights default to `h-11` (44px) for touch comfort.

### Testimonials Carousel (`src/components/TestimonialsSection.tsx`)
- **Brand-Harmonized Active Card**: The focused center card utilizes the site's primary green token (`border-primary bg-primary text-primary-foreground`) rather than stark black, harmonizing with the Desk & Paper palette.
- **Elevation & Depth**: Styled with `box-shadow: 0px 8px 0px 4px hsl(var(--primary) / 0.25)` and a subtle diagonal cut-corner line (`bg-primary-foreground/30`).
- **Contrast & Typography**: Quotes and authors render in high-contrast `text-primary-foreground`, guaranteeing WCAG 2.2 AA compliant contrast (> 7:1) across both light (Desk) and dark (Ink) themes.
- **Interactive Navigation**: Prev/Next chevron controls transition into primary green fills on hover (`hover:border-primary hover:bg-primary hover:text-primary-foreground`).

### Visitor Analytics Dashboard (`src/components/ui/advanced-stats.tsx` & `VisitStats.tsx`)
- **Brand-Accented Weekly Comparison Card**: "Visitors in the last 7 days" card is styled in `--primary` green (`border border-primary/20 bg-primary text-primary-foreground shadow-lg shadow-primary/10`), matching the site's signature tone while replacing raw dark foreground surfaces.
- **Micro-Metric Switch & Header Trigger**: Segmented toggle buttons and the header trigger icon badge consume `bg-primary text-primary-foreground` for consistent brand hierarchy.
- **Contrast-Compliant Track & Bar**: Progress bars consume `bg-primary-foreground/20` (track) and `bg-primary-foreground` (active fill) for crisp visibility under WCAG 2.2 AA standards across both themes.

---

## 6. Responsive Architecture & Device Breakpoints

The project implements responsive design principles adapted from Reactive Resume, ensuring layout integrity across all screens from compact mobile phones (320px) to ultrawide / 4K monitors (2560px+):

### Breakpoint Tokens (`tailwind.config.ts`)

| Breakpoint | Minimum Width | Target Devices / Use Cases |
|---|---|---|
| `xs` | `420px` | Large phones, phablets (compact grid switch from 1 col to 2 cols) |
| `sm` | `640px` | Landscape phones, small tablets, e-readers |
| `md` | `768px` | Standard tablets (iPad portrait), split screens |
| `lg` | `1024px` | Small laptops, iPad Pro landscape, desktop navigation threshold |
| `xl` | `1280px` | Standard desktop displays (1080p laptop/monitor) |
| `2xl` | `1536px` | Large desktop displays |
| `3xl` | `1920px` | Full HD / 2K displays with balanced container margins |
| `4xl` | `2560px` | Ultrawide & 4K high-resolution displays |

### Fluid Typography Scales (`src/app/globals.css`)

Avoids abrupt layout shifts using CSS `clamp()`:
- **Hero Title (`.title`)**: `clamp(2rem, 5.2vw + 0.5rem, 3.25rem)` (scales smoothly from 32px on narrow mobile to 52px on desktop).
- **Section Titles (`.section-title`)**: `clamp(1.35rem, 2.4vw + 0.3rem, 1.875rem)` (scales between 22px and 30px).
- **Lead Text (`.lead`)**: `clamp(1.0625rem, 1.4vw, 1.3125rem)` with balanced line height.
- **Watermark Wordmark**: `clamp(36px, 13.8vw, 175px)` in footer.

### Touch Target & Mobile Usability Standard
- **WCAG 2.2 Level AA Touch Target (2.5.8 & 2.5.5)**: Every button, interactive chip, toggle, and nav control includes the zero-layout-shift `.touch-target` utility. On coarse pointer devices (`@media (pointer: coarse)`), an invisible `::after` hit area expands to at least `44×44px` centered on the control without changing desktop element styling.
- **Safe Area Insets**: `viewportFit: "cover"` in root metadata handles notch and dynamic island safe areas.
- **Mobile Menu Drawer**: Includes full navigation, page links, and `<ViewModeToggle />` so mobile visitors (<380px) can easily alternate between Engineer and Recruiter portfolio views.
- **Horizontal Overflow Shield**: `overflow-x: clip; width: 100%; max-width: 100vw;` on `body` eliminates unintended horizontal jitter or mobile swipe bounce.

---

## 7. Light / Dark Theme Architecture

- **Token Consistency**: All components, cards, borders, typography, and charts consume semantic CSS custom properties defined in `src/app/globals.css`.
- **Zero-Flicker Transition**: Inspired by Reactive Resume, theme toggling temporarily suppresses transitions for one frame (`applyThemeClass`), preventing mismatched element color easing or visible repaint flashing.
- **Interactive Light Switch (`src/components/ThemeToggle.tsx`)**: Physics-based pull cord with spring physics, accessible keyboard trigger, audio feedback, and dark/light Material Symbols icon rotation.
- **Contrast Ratios**: Exceeds WCAG 2.2 AA (4.5:1 for body copy, 7:1 for headings) across both light (Desk) and dark (Ink) modes.

---

## 8. Iconography

One rule (Phase 3): **Material Symbols for UI chrome, Lucide only for domain glyphs the subset lacks, brand marks from the tool icons.**

- **Material Symbols Rounded** (`src/components/ui/icon.tsx`, 150-glyph subset, 52 KB): arrows, chevrons, close, check, search, refresh, mail, calendar, download, lock, link, error, open-in-new and other controls. 28 files were converted from Lucide in Phase 3; Radix icons are gone.
- **Lucide**: domain glyphs not in the subset (bot, terminal, cloud, database, git branch, workflow, shield…) and icons passed around as data. Adding a Material glyph needs a new subset of the font (Reactive Resume's `icons:build`, `fonttools pyftsubset`).
- **Tool & Platform Icons**: SVG vector logos in `public/icons/tools/` mapped through `src/lib/tool-icons.ts`.
