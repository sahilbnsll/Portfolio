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
- Footer name (`.wordmark-rise` on the wrapper, `.fw-*` on the letters, `components/footer/FooterWordmark.tsx`): the wrapper rises from 60% below its slot as the footer enters, and each letter also starts `--lift` units lower (22 + 9 per letter) and settles as `--p` reaches 1, so the letters land one after another. The name is an SVG drawn from `lib/glyphs.ts`, not text, so there is no font size to tune. Hover (hover devices only) slices a letter along its waist and lights it in the rose-to-sky gradient (`.fw-glow`); click flips it (`fw-flip`, 700 ms). Reduced motion: shown in place, no slice, flip or glow transition. See "Footer name" in section 5.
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

### Hero photo deck (`src/components/SwipeCards.tsx`)
A loose pile of 8 photos (`src/data/photos.ts`). Throw the top card in any direction, or use the buttons or the arrow keys; a thrown card tucks under the pile, so the deck never runs out. Pure rules (`wrap`, `deckPose`, `tiltFor`, `isThrow`, `flyTarget`, `pad2`) are in `src/lib/deck.ts`.

| Property | Value |
|---|---|
| Card size | 160 x 214 px on phones, 196 x 262 px from `sm` |
| Fly (throw and pull back) | 0.42 s, `EASE_OUT_STRONG` |
| Snap back (drag released short of a throw) | spring, `stiffness: 430, damping: 34, mass: 0.3` |
| Pile pose per depth | `y` -12 px, `scale` -0.04, shade +0.1; up to 3 cards drawn behind the top one |
| Tilt | stable per card, up to 6 deg for cards behind the top; the top card is flat |
| Lean while dragging | up to 18 deg, pivoting about the bottom edge |
| A drag is a throw when | it moved over 0.28 of the card width, or was released faster than 0.55 px/ms after moving over 24 px |
| Pile settle | 0.5 s `EASE_OUT_STRONG`; a card tucked under the pile disappears at once |

- Accessibility: the wrapper is `role="region"` with `aria-roledescription="carousel"` and `aria-label="Photos of Sahil"`, focusable; ArrowRight throws, ArrowLeft pulls the last card back. A polite live region announces "Photo N of 8: <alt>". Only the top card carries alt text; cards behind are `aria-hidden`. The counter is `aria-hidden` (the live region says it).
- No autoplay, deliberately: moving content the visitor did not start needs a pause control (WCAG 2.2.2).
- Loading: only the nearest 5 photos load up front; the rest load as they come near and are kept once loaded.
- Reduced motion: no fly animation (the next photo is simply on top), no tilt, no drag lean.

### Footer name (`src/components/footer/FooterWordmark.tsx`)
SAHIL / BANSAL drawn as SVG from the geometric alphabet in `src/lib/glyphs.ts` (cap height 100 units, 12-unit gap), so it needs no font and looks the same everywhere. Decorative (`aria-hidden`); the name is already the heading link above it.
- Calm state: foreground ink at 20% fading to 3% toward the baseline (theme-aware).
- Hover (hover devices only): the letter's halves slide 5 px apart along its waist and the lit layer (rose, pink, violet, indigo, sky) fades in over 350 ms. Click flips the letter (`scaleY`, 700 ms).
- The N of BANSAL is a "shutter" of three blades. Its pivot eases toward the pointer (`approach`, 0.12 per 1/60 s, a `requestAnimationFrame` loop that stops once it is within 0.05 units of its target); click turns the blades a quarter.
- Phones: the two words stack at equal letter size. Reduced motion: still, with no rise, slice, flip or pivot following.

### Smooth cursor (`src/components/SmoothCursor.tsx`)
A site-wide rounded arrow for mouse users, mounted in `Providers.tsx`. The 25 x 27 arrow comes from the "smooth cursor" reference: a filled body, an outline drawn just outside it, and a faint shadow copy.

| Property | Value |
|---|---|
| Shown when | `(hover: hover) and (pointer: fine)`; the native cursor is hidden (`html.has-smooth-cursor`) only after the first real mouse move and not in `forced-colors` |
| Position spring | `stiffness: 520, damping: 42, mass: 0.8` (a soft trail behind the pointer) |
| Turn | the arrow rotates to face the direction of travel (spring `300 / 60 / 1`). The heading accumulates, so it takes the short way round; below 0.1 px/ms it keeps its last heading, so it does not snap back when the pointer stops |
| Scale | 1; 0.95 while moving; 1.18 over clickable things; x0.86 while the left button is held (spring `500 / 35 / 1`) |
| Colour | `--foreground` fill with a `--background` outline and a 12% shadow copy; over clickable things the fill is `--primary` |
| Click point | the middle of the arrow: it is centred on the pointer, as in the reference |
| Native cursor kept (arrow fades out) | text-type inputs, `textarea`, `select`, `iframe`, `contenteditable`, `.maplibregl-map`, `[data-cursor="native"]` |

- Keep the `NATIVE` selector in the component and the `:not(...)` list in `globals.css` ("Smooth cursor") in sync.
- Reduced motion: no lag, no turning, no scaling; the arrow sits exactly on the pointer.
- The arrow is `aria-hidden`, `pointer-events-none`, `z-[3000]`. No new dependency: it uses the `m` components and `useSpring` from the framer-motion already in the project.

### Certification cards (`src/components/CertificationsSection.tsx`)
One link card per certification, adapted from a "card curtain reveal" reference. The reference's `motion` package, Button and `mix-blend-difference` overlay were not ported: the reveal is a CSS `clip-path` transition (`.cert-curtain` / `.cert-idle` in `globals.css`), so the section is a server component with no client JavaScript. The whole card is one `<a>` (`target="_blank"`, `rel="noopener noreferrer"`, `data-slot="cert-card"`).

| Property | Value |
|---|---|
| Card | `min-h-[18rem]`, `rounded-xl`, 1 px `border-border/60`, `bg-card`, `shadow-e1` (hover: `shadow-e2`, border to `border-border`); pressed `scale-[0.99]` |
| Grid | 1 column on phones, 2 from `sm`, 3 from `lg`; `gap-4` |
| Stripe | 4 px (`h-1`) in the issuer's brand colour (`#ff9900` AWS, `#FF6C37` Postman, `#0052CC` Atlassian; hex values in the `CERT_MARK` map, allowed as brand data) |
| Logo plate | 48 px (`size-12`), `rounded-xl`, always white (`bg-white`, `p-2.5`, `shadow-e1`, 1 px ring) so the dark AWS wordmark reads in dark mode; holds the issuer's own logo, decorative (the issuer is named in text below). AWS: the existing `public/icons/tools/Aws.svg` via `next/image` (32 px wide). Postman and Atlassian: drawn inline from the `simple-icons` package (CC0, already a dependency) in the brand colour. No downloads and no new dependency. An unlisted certification gets an empty plate and a violet (`#8b5cf6`) stripe |
| Text | issuer `text-micro` uppercase; name `text-heading`; "Issued <date>" `text-caption`, pushed to the bottom of the body |
| Reveal slot | 7.25rem (`h-[7.25rem]`), below the body; holds two layers on top of each other |
| At rest | `.cert-idle`: "Credential ID" label and the ID in mono (`break-all`) over a hairline top border |
| Curtain | `.cert-curtain`: `bg-foreground` / `text-background` (theme tokens, so ink flips with light and dark); a one-line summary and "Verify on <host>" (host from `credentialUrl`, `www.` / `api.` dropped) |
| Open (hover or keyboard focus) | `clip-path` from a zero-width strip at the middle (`polygon(50% 0, 50% 0, 50% 100%, 50% 100%)`) to the full box; 400 ms `cubic-bezier(0.25, 1.5, 0.5, 1)` (overshoots, as in the reference) |
| Close | 300 ms `ease-out` |
| Touch (`hover: none`) | the curtain is always open and the Credential ID layer is `display: none` |
| Reduced motion | `transition: none` on the curtain (it still opens and closes, instantly) |

- Hover and focus rules are inside `@media (hover: hover)`, so a tap on a touch device never leaves a stuck state.
- Accessibility: the link's name is its text. The summary and "Verify on" text are always in the DOM (only clipped), so assistive tech reads them whether or not the panel is open; the "Verify on" row carries a visually hidden "(opens in a new tab)". The stripe, logo plate and arrow icon are `aria-hidden`. Keyboard focus shows the ring (`focus-visible:ring-2`) and opens the curtain.
- The `summary` lines in `certifications.json` were written from the course titles, not from the issuers' syllabi; the site owner should check them.

### About cards (`src/components/AboutMe.tsx`, `src/components/about/Visuals.tsx`)
The "why devops?" section: five cards adapted from a "features-8" layout. A server component with no client JavaScript; the home page wraps it in `Reveal`, so it does not animate itself. Every card has the same anatomy: a picture zone of fixed height (`h-32`, so the titles line up across a row), then a chip, a title and the text, all left-aligned.

| Property | Value |
|---|---|
| Section | `rounded-lg`, 1 px `border-border/50`, `from-card/80 to-card/60` gradient, `p-4` (`sm:p-6`), `gap-6` |
| Background | two static radial gradients (28rem): `primary` at 7% top right, `accent-text` at 6% bottom left; `aria-hidden`, `pointer-events-none`. They replace two animated blurred blobs |
| Grid | 6 columns, `gap-3` (`sm:gap-4`). Cards 1 and 2: full width on phones, half width at `sm`, a third at `lg`. Card 3: full width until `lg`, then a third. Cards 4 and 5: full width until `lg`, then half. So `lg` is three cards, then two |
| Card | `rounded-xl`, 1 px `border-border`, `bg-card`, `p-5`, `shadow-e1`; hover: `border-primary/40`, `shadow-e2` (named properties, no `transition-all`) |
| Chip | `rounded-full`, `bg-primary/10`, `text-micro` in `accent-text`, a 12 px icon |
| Title and text | title `text-heading` semibold; text `text-small`, relaxed leading, `muted-foreground` |

Pictures (all decorative, `aria-hidden`, static, theme tokens only, so light and dark both work):

| Card | Picture |
|---|---|
| Frictionless Deployments | `UptimeVisual`: a 128 px ring gauge (radius 52, stroke 7, `pathLength` 100, arc 99.2) with "99.99%" and "ingress uptime"; the figure is the ingress uptime in the architecture and career data |
| Boring Infrastructure | `QuietVisual`: 32 rounded bars in `primary`, opacity rising from 0.3 to 1, labelled "30 days ago" and "all checks passing" |
| Faster Than Light | `LoopVisual`: a falling line (36 points, seed 21, from 0.92 to 0.12, jitter 0.07) over a fading area, an end dot, and "commit / test / ship" under it |
| Reliability at Scale | `TrafficVisual`: a window frame (three dots in `danger`, `warn`, `primary` at 80%, "requests / s") around a rising line (64 points, seed 11, from 0.18 to 0.82, jitter 0.2) |
| Operational Excellence | `PipelineVisual`: an ordered list of three 40 px solid nodes (commit, CI & security gate, zero-downtime rollout) in idle, gate and done tones; the 1 px connectors run only between the nodes, and each label (max 6.5rem) sits inside the card |

- Charts come from `src/lib/sparkline.ts` (`series`, `points`, `linePath`, `areaPath`): a seeded generator, so the shapes are the same on the server and the client, with no pasted SVG path data. Lines use `vectorEffect="non-scaling-stroke"` so stretching the chart does not thicken the stroke.
- The pictures carry no information the text does not, so they are hidden from assistive tech; each card is an `<article>` with an `h3`.


### Project cards (`src/components/ProjectCard.tsx`, grid in `src/components/Projects.tsx`)
One card per project, adapted from a "project card" reference. The reference's plain `<img>`, `transition-all`, whole-card `onClick` and lucide `ArrowRight` were not ported: the picture is `next/image` (through `ImageWithSkeleton`), only named properties transition, the card is a link rather than a click handler, and the arrow is the site's own `arrow_forward` glyph. `ProjectCard` is not a client component (`<article data-slot="project-card">`). Compared with the previous card: the `BrowserFrame` around the picture and the blurred spotlight glow behind each card are gone (`BrowserFrame` is still used on the case-study page, `src/app/projects/[slug]/page.tsx`).

| Property | Value |
|---|---|
| Card | `rounded-2xl`, 1 px `border-border`, `bg-card`, `shadow-e1`, `overflow-hidden`; a flex column with `h-full` so cards in a row are equal height |
| Grid | `md:grid-cols-2` on both the compact home grid and `/projects` (one column on phones); `gap-6` (`md:gap-8` on `/projects`). Each cell wrapper is `h-full` |
| Picture | `aspect-video` (16:9) box, `bg-secondary`, 1 px bottom border at `border-border/60`; `object-cover object-top`. The case-study diagrams are 2048x1152, so they show whole instead of being cropped to a 176-192 px strip. Requested at 960x540, `sizes="(max-width: 768px) 100vw, 480px"`, `quality` 78. No image: a centred `code` glyph on the same box. Alt text is "<name>: project preview" |
| Body | `p-5`, `gap-3`. Category: `text-micro` semibold uppercase `tracking-widest`, `muted-foreground`, above the title (it used to be a badge at the right). Title: `h3`, `text-heading` semibold. Summary: `text-small`, relaxed leading, `muted-foreground`, `line-clamp-3` (`summary`, else `description`, with `**` and newlines stripped) |
| Stack tags | `ul` with `aria-label="Stack"`, `Badge` `neutral`, sorted alphabetically, at most 4 then a "+N" tag (it was 5); pushed to the bottom of the body (`mt-auto`) |
| Footer | `border-t border-border/60`, `px-5 py-3.5`. Left: "View case study" in `accent-text` with an `arrow_forward` glyph (16 px), `aria-hidden` (the title link names the card). Right: the project's own links (GitHub, live site, npm), `text-caption`, each with an icon |
| Link model | One link for the whole card: the title's `Link` is stretched over the card with `after:absolute after:inset-0`, so there is a single tab stop. The project's own links sit above it (`relative z-10`), open in a new tab (`rel="noopener noreferrer"`) and end with a visually hidden "(opens in a new tab)". A project with no case-study URL shows the name as plain text and no link |
| Hover (only inside `[@media(hover:hover)]`) | card `-translate-y-1` (4 px), `shadow-e3`, `border-input`; picture `scale-[1.04]` over 600 ms `ease-out-strong`; title to `accent-text` (`duration-standard`); footer arrow `translate-x-1`. The card transitions `transform, border-color, box-shadow` over `duration-emphasized` |
| Focus | `has-[:focus-visible]` puts `ring-2 ring-ring` with a 2 px background offset on the whole card (the title link itself has `outline-none`); the project's own links keep their own `focus-visible:ring-2` |
| Reduced motion | `motion-reduce:transform-none` on the card, the picture and the arrow, so there is no lift, zoom or nudge; colour changes remain |
| Touch | no hover rules apply, so a tap never leaves a lifted or zoomed card |
| `imageFit: "contain"` variant (logos) | optional field on a project (`cover` is the default). The picture box keeps its 16:9 shape and `bg-secondary` becomes white, the image uses `object-contain p-8` instead of `object-cover object-top` so a wide logo (e.g. the 877x284 BnyPay mark) is shown whole and never cropped, and the hover zoom still applies. The case-study page shows a logo hero instead (a 16:9 white box, `rounded-xl`, 1 px `border-border`, `object-contain` with `p-12` / `sm:p-20`, alt "<name>: logo") without the `BrowserFrame` |

- The grid wrapper (`Projects.tsx`) is a client component for the category filter and the staggered arrival; `ProjectCard` itself ships no client JavaScript beyond `ImageWithSkeleton`, the small client wrapper that shows a skeleton until the picture loads.
- Accessibility: the card's name is the title (one link, one tab stop); the picture is described by its alt text; the tag list is labelled "Stack".

### Skill grid and dialog (`src/components/CoreSkillsExpertiseSection.tsx`, `src/components/skills/`)
The nine skill areas of the "skills & expertise" section are one bordered, rounded grid of cells, adapted from a "logo cloud" reference (a bordered grid with a "+" where four cells meet and shaded cells). Not ported: the reference's brightness/invert logo filter and its full-width lines, because the logos are coloured brand marks on white plates. Cells come from every category in `src/data/skills.json` (9 today), not a hard-coded list; the colour and icon of each area are presentation data kept in the component (`META`, with a grey fallback). Hover motion is CSS only; the section does not use framer-motion (arrival comes from the home page's `Reveal`). The grid maths is pure and unit-tested in `src/lib/logo-grid.ts` (`totalCells`, `fillerCount`, `hasJunction`, `initials`).

| Property | Value |
|---|---|
| Grid | a `ul` (`rounded-2xl`, 1 px `border-border`, `shadow-e1`, `overflow-hidden`) of `li` cells: `grid-cols-1` on phones, `sm:grid-cols-2`, `lg:grid-cols-3` (9 areas make a 3 x 3 grid at `lg`). Cells are square-edged and carry inner borders only (a line below unless on the last row, a line on the right unless on the last column, worked out per layout); the grid's own border closes the outside. With 9 areas the two-column layout ends one cell short, so one empty filler `li` (`aria-hidden`, `min-h-[15rem]`, shaded) finishes the last row |
| Shading and junctions | a checkerboard per layout so neighbouring cells always differ: `bg-card` and `bg-secondary/45`. A "+" (lucide `PlusIcon`, `size-5`, `strokeWidth` 1, `text-muted-foreground/70`, `aria-hidden`, `pointer-events-none`) sits on the bottom-right corner of every cell that has a cell to its right and one below (`hasJunction`), so each "+" has four cells around it. Junctions differ between the two- and three-column layouts, so both are rendered and switched with CSS |
| Cell | a `button` (`type="button"`, `data-slot="skill-card"`, `aria-label` "Show skills: <area>") that is the dialog trigger and fills its `li`; `p-6`, `min-h-[15rem]`, `text-left`; `--skill-color` is set per cell. No card lift |
| Cell content | area icon plate (`size-11`, `rounded-xl`, area colour at 10% fill and 25% border, `aria-hidden`); an "N skills" count pill (`font-mono`, `text-micro`, `rounded-full`, bordered) with a small `arrow_forward` glyph (12 px); the area name in `text-heading` semibold; a `text-small` `muted-foreground` line (clamped to 2 lines) previewing the three strongest skills and "+N"; then, pinned to the bottom, a row of up to three skill tiles (`SkillTile`, `sm`) plus a dashed "+N" tile (`size-10`, `border-dashed`) for the rest. The tile row is `aria-hidden` |
| Skill tile | `SkillTile` (`src/components/skills/SkillTile.tsx`): a white plate (`bg-white`, `shadow-e1`, `ring-1 ring-border/60`, `overflow-hidden`; `sm` `size-10` `rounded-lg`, `md` `size-12`, `lg` `size-14`, both `rounded-xl`) holding the tool's logo from `tool-icons` or, when it has none, the skill's two initials in the area colour. `aria-hidden`: the name is always beside it in text. The logo is drawn with `next/image` `fill` inside the fixed-size, relatively positioned plate with `object-contain` and `p-2` (`sm`) or `p-2.5`, so a tall mark such as MongoDB (256 x 549) shrinks to fit instead of growing past the plate |
| Initials | `initials(name)` takes the first letter of the first two words ("Incident Response" gives "IR", "n8n" gives "N8") and skips a leading vendor word (`amazon`, `aws`), so "Amazon EKS" gives "EK" and "Amazon ECS" gives "EC". A test checks that no two logo-less tiles of one area share initials |
| Hover | only inside `[@media(hover:hover)]`, and the tile motion also needs `motion-safe`: the cell background becomes the area colour mixed 9% into `--card` (13% while pressed); a 2 px (`h-0.5`) bar in the area colour fades in along the top (also on keyboard focus); the count pill's border moves towards the area colour and its arrow nudges `translate-x-0.5`; the tiles rise `-translate-y-1` (4 px) over 450 ms `ease-out-strong` with a 40 ms stagger per tile. The cell itself does not lift |
| Focus | `focus-visible:ring-2 ring-ring` drawn inset (`ring-inset`, `z-20`) so neighbouring cells do not clip it |
| Reduced motion | `motion-safe:` variants mean no tile rise or arrow nudge; the tint, bar and border colour changes remain |
| Dialog | the shared `Dialog` with theme tokens (`bg-card`, `border-border`), `p-0`, `sm:max-w-2xl`, `max-h-[88vh]` (`sm:max-h-[90vh]`) and `overflow-y-auto`; a 4 px (`h-1`) top stripe in the area colour; header with an 11-unit icon plate, `DialogTitle` (the area name) and `DialogDescription` "N skills, strongest first. Pick one for the detail."; then `SkillCloud`, then the footer |
| Detail panel | the top of `SkillCloud` (`src/components/skills/SkillCloud.tsx`): a bordered `rounded-xl` panel (`bg-secondary/40`, `p-4`) that is an `aria-live="polite"` region, so choosing a cell is announced. It shows the selected skill's tile (`lg`), its name (`text-small` semibold), its level % (`font-mono`, `tabular-nums`) and a 6 px `role="meter"` bar (`aria-label` "<skill> proficiency", `aria-valuemin` 0, `aria-valuemax` 100, `aria-valuenow` = level) filled in the area colour, both only if the skill has a level, and the full description in `text-caption` (not clamped; it loses its top margin when there is no bar). The strongest skill is selected when the dialog opens |
| Skill cloud | below the panel, a `ul` (`aria-label` "Skills") with one cell per skill: `button[aria-pressed]` with the skill's tile (`md`), its name and its level %; `grid-cols-2` on phones, `sm:grid-cols-3`, `min-h-[6.75rem]`, `border-b border-r` on each cell inside a `border-l border-t` list, "+" junctions and shaded filler cells as in the section grid (fillers per breakpoint, so the last row is always full). Skills are sorted by level, high to low; a skill with no `level` sorts last. The selected cell is tinted with the area colour (10% mixed into `--card`) and shows the 2 px top bar; other cells use `bg-card` and `hover:bg-secondary/70`; a tile rises 2 px on hover (hover devices, `motion-safe`) |
| Trace button | in the detail panel, only for a skill that is a node in the skill-dependency graph (29 of 42, exact name match through `nodeForSkill` in `src/lib/skill-explore.ts`): `hub` glyph plus the word "Trace" from `sm` up, `aria-label` "Trace <skill> in the skill graph", `touch-target`, bordered, `focus-visible:ring-2`. It is wrapped in `DialogClose`, so it closes the dialog; then `requestSkillExplore` scrolls to `#skill-graph` (`behavior: auto` under reduced motion, otherwise smooth) and dispatches a `skill-explore` event on `window` that `SkillsExplorer` handles by switching to the Explore view with the trail starting at that skill |
| Footer | a one-line hint ("Trace shows where a skill sits in the dependency graph", from `sm` up) and the shared `Button`s: Close (`outline`, `sm`) and "View in graph" (`sm`, scrolls to `#skill-graph` without changing where the map starts); both close the dialog |

- Levelless skills: `level` is optional (`Skill.level?: number`). A skill without one (Jira Service Management) shows its tile, name and description only: no percentage and no `role="meter"` bar in the detail panel, no percentage in its cell, and it sorts last. It is not a node in the skill-dependency graph, so it has no Trace button either.
- Accessibility: each cell's name is its `aria-label`; the dialog's skill cells are real buttons with `aria-pressed`; decorative icons, plates, tiles and logos are `aria-hidden`; the dialog is the Radix `Dialog` (focus trapped, Escape closes, focus returns to the cell); the detail panel is a polite live region and a level is exposed as a meter, not only as a bar.
- Tests: `src/lib/logo-grid.test.ts` and `src/lib/skill-explore.test.ts` (unit) and `e2e/skills.spec.ts` (browser).

### Philosophy bento (`src/components/philosophy/PhilosophyBento.tsx`, pictures in `src/components/philosophy/visuals.tsx`, words in `src/data/philosophy.ts`)
The "engineering philosophy" section: four cards in an offset bento, adapted from a "bento grid" reference. Not ported from the reference: its endless `setInterval` loops, white-on-zinc fixed colours, `whileHover` scaling and framer-motion. The pictures use theme tokens, run from CSS and stop. The title and sentence of each card are the owner's words, unchanged (they used to be an icon beside each sentence, an inline array in `HomePage.tsx`). `PhilosophyBento` is a small client island (it needs an `IntersectionObserver` and a pointer handler); the cards are still server-rendered HTML.

| Property | Value |
|---|---|
| Grid | `mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6`. Phones: one column. From `sm`: two columns, the first and last cards `col-span-2` (full width). From `lg`: six columns, offset so it reads as a bento: Stateless by Default wide (`lg:col-span-4`), Design for Failure narrow (`lg:col-span-2`), Observability > Monitoring narrow (`lg:col-span-2`), IaC or It Didn't Happen wide (`lg:col-span-4`) |
| Card | `<article data-slot="philosophy-card" data-principle="<id>">`: flex column, `gap-4`, `rounded-2xl`, 1 px `border-border`, `bg-card`, `p-4` (`sm:p-5`), `shadow-e1`; hover: `border-input`, `shadow-e2`, on `border-color` and `box-shadow` only (`duration-standard ease-enter`). The card does not lift or scale. Not a link or a button |
| Picture panel | `.ph`, `aria-hidden="true"`, `h-44` (11rem), `overflow-hidden`, `rounded-xl`, 1 px `border-border/60`, `bg-secondary/40`. Carries `data-play="true"` while it plays, `"false"` at rest |
| Title and text | title `h3`, `text-heading` semibold, `leading-tight`, `foreground`; sentence `text-small`, relaxed leading, `muted-foreground` (`mt-1.5`) |
| Colours | theme tokens only, so light and dark both work: `primary`, `accent-soft` / `accent-text`, `danger`, `warn` / `warn-soft` / `warn-text`, `muted`, `card`, and the `term-*` set for the terminal block |

Pictures (decorative; each is a one-shot story of about 5 s, and the resting state with no animation is the finished story):

| Card | Story | Motion (`.ph-*`, only while `data-play="true"`; each runs once) |
|---|---|---|
| Stateless by Default | Three pods are replaced one by one. The old pod sinks out, the new one drops in with a ring pulse, and a dot runs up a line from the state bar (database, cache, object store) to show the new pod reattaching to the same state. The caption changes from "rolling out a new version…" to "3 pods replaced, state untouched" | `ph-old` (sinks out, 0.5 s), `ph-new` (drops in, 0.7 s), `ph-ring` (pulse, 1 s), `ph-flow` (dot runs up, 0.8 s), each started 1.4 s apart per pod (`--i`); captions `ph-cap-out` (4.4 s) and `ph-cap-in` (0.6 s from 4.2 s). The state bar never moves |
| Design for Failure | A "load balancer" chip sends packets down a line to `node-a`, `node-b`, `node-c`. `node-b` goes dim with a red dot and gets no packets while the others take more (the reroute), then recovers. Captions: "3 nodes, balanced" > "node-b down, rerouted" > "recovered, nobody noticed" | `ph-pkt` packets (0.75 s each, delays per node in `visuals.tsx`: 6 for a, 3 for b, 6 for c); `ph-ok` / `ph-bad` swap node-b's dot between `primary` and `danger` and `ph-dim` dims it (one 5 s animation each, down from about 38% to 82%); captions `ph-cap-out`, `ph-cap-blink`, `ph-cap-in` |
| Observability > Monitoring | First what monitoring shows: a "monitoring · p95 latency" bar chart climbing (the last three bars in `danger`), an "alert" chip and "something is slow, but what?". Then it cross-fades to the trace ("observability · trace"): the `GET /checkout`, `auth`, `cart`, `db.query` spans grow in order, and the slow `db.query` span (in `warn`) is ringed and tagged "slow: db.query" | `ph-mon` (fades out, 3.2 s), `ph-bar` (bars rise from the bottom, 0.07 s apart), `ph-pop` (alert chip at 1.5 s), `ph-trace` (fades in at 2.5 s), `ph-grow` (spans grow from the left, 0.7 s, from 2.9 s, 0.3 s apart), `ph-glow` (ring around the slow span, from 4.2 s), `ph-pop` (tag at 4.3 s) |
| IaC or It Didn't Happen | A terminal block (`term-bg`): `$ terraform plan` typed character by character, then the real plan output from the cost-optimisation case study (`+ aws_vpc_endpoint.s3`, `Plan: 1 to add, 0 to change, 0 to destroy.`) slides in. Under it the chips `pull request` > `plan` > `apply` light up one after another, with a check on `apply` | `ph-type` (a terminal-coloured cover slides off the command in `steps(16)`, 0.9 s), `ph-line` (output lines slide in 6 px and fade in, from 1.4 s, 0.5 s apart), `ph-lit` (each chip's highlight fades in, from 2.6 s, 0.55 s apart), `ph-pop` (check at 4.1 s) |

Resting state (what shows with no `data-play`, before the first play, with reduced motion, or without JavaScript): the elements that only exist during the story (`ph-old`, `ph-ring`, `ph-flow`, `ph-pkt`, `ph-cap-out`, `ph-cap-blink`, `ph-mon`, `ph-bad`, `ph-glow`) are `opacity: 0` and `ph-type` is `scaleX(0)`, so the picture shows the end of the story: the new pods and "3 pods replaced, state untouched", three healthy nodes and "recovered, nobody noticed", the trace only, and the whole terminal and all three chips lit.

Playing rules (`PhilosophyBento.tsx`):
- The panel plays when its card is 40% in view (`IntersectionObserver`, `threshold: 0.4`), once, then the observer disconnects. Without `IntersectionObserver` the card stays on the finished picture.
- It plays again on `pointerenter`, at most once every 5 s (`REPLAY_AFTER_MS`), and only after the first play. Each play increments a counter used as the panel's React `key`, which remounts the panel and restarts every animation.
- Motion is CSS only (`globals.css`, "Engineering philosophy pictures"): `.ph[data-play="true"] .ph-*` rules, every animation with one iteration and `fill-mode: both` so a delayed animation holds its first frame, sequenced with `--i` (index), `--d` (delay) and `--t` (duration) custom properties. Keyframes change `transform` and `opacity` only (no filter, width, height, top, left, margin, box-shadow or background); a unit test enforces it. Positions in `visuals.tsx` use `left` / `top` offsets, not Tailwind translate classes, because an animation's `transform` would replace them.
- Nothing loops. Each story ends on its resting picture after about 5 s and does not repeat until the card is entered again (WCAG 2.2.2).
- Under `prefers-reduced-motion: reduce`, `.ph [class*="ph-"] { animation: none !important }`, so the pictures never play and stay on the finished picture.
- Accessibility: the panel is `aria-hidden`; the title and sentence carry the meaning. The cards are not links or buttons, so there is no tab stop.
- Tests: `src/lib/philosophy.test.ts` (unit: four principles, the owner's titles, a picture per principle, the stylesheet defines every `ph-*` class used and animates compositor properties only) and `e2e/philosophy.spec.ts` (browser).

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
- **Footer name**: no font size. It is an SVG that fills the container width (`width: 100%`, `height: auto`); on phones the two words stack and are sized so the letters match (`--word-w`, each word's share of the widest).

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
