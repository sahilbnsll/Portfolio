# Sahil Bansal Portfolio

Production portfolio for Sahil Bansal, a DevOps and cloud infrastructure engineer focused on AWS, Terraform, CI/CD, observability, automation, and reliability engineering.

Live site: `https://sahilbansal.net`

## Product Positioning

This project is not a static profile page. It is a portfolio application designed to do four jobs well:

- Present Sahil's technical profile clearly to recruiters and hiring managers.
- Show depth through structured project case studies instead of shallow project cards.
- Provide a recruiter-friendly interactive resume with skill and experience filtering.
- Answer common portfolio questions through an embedded AI assistant trained on the site's public content.

## Core Features

- App Router-based portfolio with route-level metadata, search keywords, a sitemap and structured data (Person + WebSite site-wide, Blog on `/blog`, BlogPosting on each hosted article).
- Home page in reading order: hero → core stack → why DevOps + impact stats → experience → featured projects → cloud architecture → skills & expertise → skill dependencies → testimonials → certifications → GitHub activity → recent posts → engineering philosophy → terminal. It includes a step-through **cloud architecture walkthrough** (request path and delivery pipeline: rail of stops, prev/next and arrow keys, problem / what I built / result, config on request), an **experience / education timeline** (adapted from 21st.dev timeline-01: line and ring dots, logo, role, dates, duration, metrics highlighted, extra highlights behind an expand, tech badges taken only from tools each role's text names; the heading switches between "experience" and "education" with the tab), a live GitHub activity skyline, certifications, testimonials, and recent posts.
- Projects index with category filtering (12 projects today).
- Project case-study pages with structured sections such as Overview, Problem, Solution, Trade-offs, Results, Decisions, Architecture, Pipeline, and Incidents. A short entry (such as the BnyPay Jira Service Management one) is shown as written: when a project has no decisions, architecture, pipeline or incidents, those four sections are skipped entirely instead of showing "not published" placeholder sentences (a project with some of that data keeps the placeholders for the parts it lacks). A project whose `imageFit` is `contain` (a logo) shows the picture whole on white, without the browser frame.
- Interactive resume with search, skill filters, experience timeline, education, and linked project highlights.
- **Recruiter/Engineer view modes** for tailored presentation of content.
- **System status indicators** for operational visibility.
- Embedded AI assistant backed by a multi-provider failover cascade (Google Gemini, Mistral AI, OpenRouter, Groq, and GitHub Models). Its system prompt is built from the same JSON as the site, including case-study routes and every article with its link, so it can only point at pages that exist.
- **Terminal window**: the terminal icon in the header (or `` Ctrl+` ``, or the "explore by terminal" card on the home page) opens a macOS-style window that rises from the bottom of the screen: red hides it, yellow minimizes it into a chip, green toggles full screen, and double-clicking the title bar zooms. On phones it is a bottom sheet that follows the keyboard. Inside is a read-only zsh-style shell over the portfolio: a virtual filesystem (`cd`, `ls`, `cat`, `tree` over `~/projects`, `~/blog`, `~/experience`, `~/skills`, `~/certifications`), Tab completion, history (↑ ↓), `&&`, `;` and pipes (`ls blog | grep terraform`), `grep -r` over all content, `whoami`, `neofetch` (what this site is built with, read from `package.json`), `route <skill>`, `project`, `blog`, `stats`, `contact`, `open <project | article | page | section>`, `theme light|dark`, aliases (`alias`), and simulated `terraform`, `kubectl`, `aws`, `gh`, `docker`, `git` that print what the real tool would. All output is read from the data files. The chat assistant can open it too (`open_terminal` action).
- **GitHub activity skyline**: a year of contributions from the public GitHub calendar, as a heat map that morphs into an orbitable 3D skyline (refreshed every 6 hours via ISR, hidden if the fetch fails).
- **Skill dependencies** section with two views of one skill map: an **Explore** card where you start at DevOps, hover a neighbour to preview it and select it to move there (the text and case studies follow), and a **Graph** view where hovering any node traces its whole route back to the centre. Both read `src/data/skill-graph.json`, which is built from the resume.
- Visitor statistics dashboard backed by Vercel Web Analytics: inspectable daily chart (visitors / page views), week-over-week comparison, pages per visit and busiest day.
- Contact page with reach-me cards, an accessible contact form (Formspree) and a full-width Cal.com booking calendar.
- Home hero contact row: copy email in place, plus GitHub, LinkedIn, X and Medium icons with hover cards styled like each platform's profile card.
- **Hero photo deck** (`src/components/SwipeCards.tsx`): a loose pile of 14 photos. Throw the top card in any direction (drag and let go), or use the Next / Previous buttons or the left / right arrow keys; thrown cards tuck under the pile so the deck never runs out. It is a labelled carousel region (`aria-roledescription="carousel"`) with a "01 / 14" counter, a title label and a live region that announces each photo's alt text. Only the nearest 5 photos load up front (`PRELOAD_DEPTH`). No autoplay (WCAG 2.2.2); with reduced motion the next photo appears at once and the cards sit flat. The rules (pose, tilt, what counts as a throw) are pure functions in `src/lib/deck.ts`; the photos and their descriptions are in `src/data/photos.ts`.
- **Footer name** (`src/components/footer/FooterWordmark.tsx`): SAHIL / BANSAL drawn as SVG from a built-in geometric alphabet (`src/lib/glyphs.ts`), so it loads no font. The letters rise in one after another as the footer scrolls into view. On hover devices a letter slices along its waist and lights up in the rose-to-sky gradient, and a click flips it. The N of BANSAL is a three-blade "shutter" whose pivot eases toward the pointer; a click turns it a quarter. The two words stack on phones at the same letter size. Decorative (`aria-hidden`); still with reduced motion.
- **Smooth cursor** (`src/components/SmoothCursor.tsx`): on mouse devices (`hover: hover` and `pointer: fine`) the pointer is a rounded arrow that glides on a spring and turns to face the way it is travelling (it keeps its heading when the pointer stops), shrinks slightly while moving and presses in while the button is held, and grows and takes the accent colour over clickable things. It is centred on the pointer, so a click lands at its middle. The native cursor comes back over text fields, selects, embedded frames and the map. Touch and pen never see it; with reduced motion there is no lag, turning or scaling.
- **Certification cards** (`src/components/CertificationsSection.tsx`, adapted from a "card curtain reveal" reference): each certification is one card that links to the credential in a new tab, with a 4 px stripe in the issuer's brand colour, a white plate with the issuer's own logo (AWS from the existing `public/icons/tools/Aws.svg`; Postman and Atlassian drawn from the `simple-icons` package already in `package.json`, CC0, so no downloads and no new dependency), the issuer, the name and "Issued <date>". The bottom slot shows the Credential ID at rest; on hover or keyboard focus an ink-coloured panel (theme foreground/background, so it flips with light and dark) opens from the middle of the card with a one-line summary of the certification and "Verify on <host>". On touch screens the panel is always open. It is CSS only (`.cert-curtain` in `globals.css`, a `clip-path` transition), so the section is a server component with no client JavaScript and no new dependency (the reference's `motion` package, Button and blend-mode overlay were not ported). The panel text stays in the DOM while clipped, so screen readers read it. Browser tests in `e2e/certifications.spec.ts`.
- **"Why devops?" cards** (`src/components/AboutMe.tsx`, pictures in `src/components/about/Visuals.tsx`): five cards that share one anatomy (a picture zone of fixed height so the titles line up across a row, a chip, a title and the text, all left-aligned). Three columns from `lg` (three cards in the first row, two in the second), two columns at `sm` for the first two cards, one column on phones. Each picture says something about its card: an uptime gauge (99.99% ingress uptime), a status strip of passing checks (boring infrastructure), a falling "feedback loop" line (commit, test, ship), a traffic chart in a window frame, and a horizontal pipeline (commit, CI & security gate, zero-downtime rollout) whose connectors run only between solid nodes. The charts are drawn from seeded series (`src/lib/sparkline.ts`) instead of pasted SVG path data. It is a server component with no client JavaScript, uses theme tokens only, and the background is two static radial gradients (no animated blur). Browser tests in `e2e/about.spec.ts`.
- **Project cards** (`src/components/ProjectCard.tsx`, grid in `src/components/Projects.tsx`, adapted from a "project card" reference): each card is one link to the case study (a stretched link on the title, so there is a single tab stop), with the project's own links (GitHub, live site, npm) above it, opening in a new tab. The picture is a 16:9 box that shows the 2048x1152 case-study diagrams whole (a project with `imageFit: "contain"`, used for logos, shows the picture whole on white with padding instead of filling the box; they used to be cropped to a thin strip inside a fake browser frame, which was dropped from the card; `BrowserFrame` is still used on the case-study page). The category is a small uppercase line above the title, stack tags are a labelled list (at most 4, then "+N"), and the summary clamps to 3 lines. Only on devices with a real hover (never on a touch tap, and not under reduced motion) the card lifts 4 px with a stronger shadow, the picture zooms to 1.04 over 600 ms, the title turns to the accent colour and the arrow nudges forward; keyboard focus rings the whole card. The card is a server component (no client JavaScript of its own) and the blurred "spotlight glow" behind each card was removed. The grid is two columns from `md` on both the home page and `/projects`. The reference's plain `<img>`, `transition-all`, whole-card click handler and lucide arrow were not ported. Browser tests in `e2e/project-cards.spec.ts`.
- **Skills & expertise grid** (`src/components/CoreSkillsExpertiseSection.tsx`, adapted from a "logo cloud" reference): the skill areas, taken from every category in `src/data/skills.json` (9 today), are one bordered, rounded grid of cells with inner borders only, a checkerboard of shading and a "+" (lucide `PlusIcon`) where four cells meet. It is 3 columns from `lg` (3 x 3), 2 columns from `sm` with one empty filler cell finishing the last row, and 1 column on phones (it used to be a hard-coded list of 8 that left out "Workflow Automation & AI"). Each cell is a `button` (`data-slot="skill-card"`, `aria-label` "Show skills: <area>", `min-h-[15rem]`) that opens a dialog, and holds the area's icon plate, an "N skills" count pill with a small arrow, the large area name, a line previewing the three strongest skills and "+N", and a row of up to three skill tiles plus a dashed "+N" tile. A tile (`src/components/skills/SkillTile.tsx`) is the tool's logo on a white plate, or the skill's two initials in the area colour when it has no logo (`initials()` skips a vendor prefix, so "Amazon EKS" and "Amazon ECS" differ). The logo is drawn with `next/image` `fill` inside a fixed-size, relatively positioned plate so `object-contain` always applies (a tall mark such as MongoDB, 256 x 549, used to grow past its tile). On hover (only where `hover: hover`, and never under reduced motion) the cell takes a tint of the area colour, a 2 px bar in that colour appears along the top, and the tiles rise 4 px with a 40 ms stagger; the cell does not lift, and keyboard focus shows an inset ring. The reference's brightness/invert logo filter and full-width lines were not ported, because the logos are coloured brand marks on white plates. The section does not use framer-motion (CSS only; its arrival comes from the home page's `Reveal`). **The dialog** (`max-w-2xl`, `src/components/skills/SkillCloud.tsx`) has a coloured top stripe, a header (icon plate, area name, "N skills, strongest first. Pick one for the detail."), a detail panel (an `aria-live="polite"` region with the selected skill's tile, name, level % and a `role="meter"` bar only if it has a level, its description, and a **Trace** button only for a skill that is a node in the skill-dependency graph), then the same logo-cloud grid with one `button[aria-pressed]` per skill (2 columns on phones, 3 from `sm`, filler cells and "+" junctions; strongest first, skills with no `level` last). The strongest skill is selected when the dialog opens and picking a cell updates the detail. Trace (29 of 42 skills have a node, matched by exact name in `nodeForSkill`) closes the dialog, scrolls to `#skill-graph` and starts the explorer from that skill (`requestSkillExplore` in `src/lib/skill-explore.ts` dispatches a `skill-explore` window event that `SkillsExplorer.tsx` listens for). The footer has Close and "View in graph"; the dialog uses theme tokens. The grid maths (`totalCells`, `fillerCount`, `hasJunction`, `initials`) is in `src/lib/logo-grid.ts`. Browser tests in `e2e/skills.spec.ts`.
- **Engineering philosophy bento** (`src/components/philosophy/PhilosophyBento.tsx`, pictures in `src/components/philosophy/visuals.tsx`, words in `src/data/philosophy.ts`, adapted from a "bento grid" reference): the four defaults (Stateless by Default, Design for Failure, Observability > Monitoring, IaC or It Didn't Happen) are an offset bento: 1 column on phones, 2 columns from `sm` with the first and last cards full width, and a 6-column grid from `lg` (wide 4 + narrow 2, then narrow 2 + wide 4). Each card has an `aria-hidden` picture panel above the owner's unchanged title and sentence, and each picture is a one-shot story of about 5 seconds. Stateless by Default: three pods replaced one by one (the old pod sinks out, the new one drops in with a ring pulse, and a dot runs up from the database / cache / object-store bar to show the new pod reattaching to the same state), with a caption that changes from "rolling out a new version…" to "3 pods replaced, state untouched"; Design for Failure: a load balancer sends packets to three nodes, `node-b` goes dim with a red dot and gets no packets while the others take more (the reroute), then recovers, with captions "3 nodes, balanced" > "node-b down, rerouted" > "recovered, nobody noticed"; Observability > Monitoring: first what monitoring shows (a p95 latency bar chart climbing, an alert chip, "something is slow, but what?"), which cross-fades to the trace, whose spans grow in order with the slow `db.query` span ringed and tagged; IaC or It Didn't Happen: `$ terraform plan` typed character by character (a terminal-coloured cover slides off in 16 steps), then the real plan output from the cost-optimisation case study (`+ aws_vpc_endpoint.s3`, `Plan: 1 to add, 0 to change, 0 to destroy.`) slides in, and the pull request > plan > apply chips light up one after another, with a check on apply. Motion is CSS only, transform and opacity only (a unit test enforces it), driven by `data-play` on the panel: every animation runs once (`fill-mode: both`, delays sequence the story), nothing loops, and the resting state is the finished picture (the last frame of each story). It plays when the card is 40% in view (`IntersectionObserver`, once) and again on pointer enter (at most once every 5 s; the panel is remounted through a React key), and never plays under reduced motion. The cards are not links or buttons. The reference's endless `setInterval` loops, white-on-zinc fixed colours, `whileHover` scaling and framer-motion were not ported; the pictures use theme tokens. This replaced the old inline four-card icon-and-text list in `HomePage.tsx`.
- Contact form wired to Formspree, enhanced with semantic status tokens (`danger-soft`, `danger-text`), accessible field validation, and button loading state.
- **Enterprise Design System after Reactive Resume**: warm "Desk & Paper" palette (paper/ink neutrals, emerald primary accent, `shadow-e1`/`shadow-e2`/`shadow-page` elevation), Hanken Grotesk for UI and reading, Newsreader for display headings (both self-hosted from `src/fonts/`, no Google Fonts request), self-hosted Material Symbols Rounded icons (52 KB subset, `src/components/ui/icon.tsx`), and full semantic status tokens (`warn`, `danger`, `info`). See [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).
- **Responsive Architecture & Multi-Device Scaling**: Extended breakpoints (`xs: 420px`, `sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1536px`, `3xl: 1920px`, `4xl: 2560px`) guarantee fluid layouts from compact mobile phones (320px) to ultrawide / 4K displays. Fluid clamp typography (`clamp()` for `.title`, `.section-title`, and `.lead`) prevents layout shifts and awkward word wraps.
- **Mobile Touch Standards (MNC Grade)**: Zero-layout-shift `.touch-target` guarantees a minimum 44×44px interactive hit area on touch devices (`pointer: coarse`). Notch safe-areas are handled with `viewportFit: "cover"`, and iOS auto-zoom on input focus is prevented via coarse pointer font-size normalization. Mobile navigation includes an in-drawer View Mode switcher.
- **Micro-Interactions & Jitter-Free Transitions**: `Swap` component (`src/components/ui/swap.tsx`) utilizes stacked CSS grid layout with scale and blur transitions, completely eliminating layout jumps when toggling states (e.g., copying links, sending messages).
- **Pull-cord theme switch** in the header: a sun/moon icon chip on a cord. Pull and let go, or click / press Enter (the cord gives a short tug). The page switches in a single frame with transitions suppressed for that frame, the icon turns in, and a switch-on / switch-off click plays.
- **No flicker by construction**: no full-screen animated backgrounds; internal links use `next/link` (no full page reloads); page transitions only enter (no exit/re-enter double flash); hover lifts move an inner element so the hover target never slides out from under the cursor; framer-animated elements only CSS-transition colour and shadow.
- **Shared motion tokens** (`src/lib/motion.ts`, `--d1/--d2/--d3/--ease` in `globals.css`): 120 / 200 / 320ms, `EXIT = 0.7`, `TAB_SPRING` (`stiffness: 420, damping: 32`), and `METRIC_SPRING`, used by page transitions, tab pills, section reveals, and metric counters.
- **Smooth scrolling by design**: the decorative background pauses while scrolling and resumes after; WebGL clouds stop rendering off-screen; large cards use solid tints instead of `backdrop-filter`.
- **Complete SEO & Metadata Architecture**: Server-rendered metadata across `/`, `/projects`, `/blog`, `/contact`, and `/resume` with canonical URLs, OpenGraph/Twitter previews, and JSON-LD schemas. See [docs/PERFORMANCE_AND_SEO.md](docs/PERFORMANCE_AND_SEO.md).
- Privacy page and blog support.

## Architecture Overview

### Rendering model

- `src/app/layout.tsx` provides the global shell, fonts (`next/font/local`, files and licences in `src/fonts/README.md`), metadata defaults, analytics, and providers. Feature styles live with their feature: the MapLibre stylesheet is imported by `ui/expand-map.tsx`, so only the home page loads it.
- `src/app/page.tsx` is server-rendered and owns home-page metadata plus Person JSON-LD. It also fetches the GitHub contribution calendar (`src/lib/github-contributions.ts`, revalidated every 6 hours) and passes it to the client.
- `src/components/home/HomePage.tsx` is the home page, a **server component**: copy, layout and recent posts are static HTML that never hydrates, and interactive parts are client islands (`src/components/home/islands.tsx`: `Reveal` arrival wrapper, `ViewSwitch` for the recruiter view, `HeroAge`, `Wave`, `HashScroll`, plus the existing section components, and `philosophy/PhilosophyBento`, a small client island that only starts a card's picture when it scrolls into view or the pointer enters it; its cards are still server-rendered HTML). Project data is parsed on the server (`src/lib/projects.ts`) and passed to cards trimmed (`CardProject`), so `projects.json` and zod stay out of the client bundle. Loading strategy (measured in `docs/PERFORMANCE_AND_SEO.md`): the hero map paints a static, theme-matched picture (`HeroMap.tsx`, `public/img/map-{light,dark}.webp`) and the live MapLibre map loads once the page is idle or on first pointer; the GitHub skyline mounts through `LazyMount` as it nears the viewport; the terminal window and its shell engine are a lazy chunk fetched on first open (or on hover/focus of a button that opens it); the recruiter-view resume is a separate chunk; framer-motion's features load async via `LazyMotion` (components use `m.*`).
- Project pages are generated from structured JSON content in `src/data/projects.json`.

### State and providers

- `src/components/Providers.tsx` wires theme state, chat state, recruiter/engineer view mode, chat mounting, error boundaries, and toasts.
- `src/contexts/ChatContext.tsx` drives the AI assistant UI state.
- `src/contexts/ViewModeContext.tsx` controls engineer vs recruiter presentation mode with toggle support.

### View Modes

- **Engineer Mode**: Technical depth, architecture diagrams, pipeline details, incidents.
- **Recruiter Mode**: High-level impact, metrics-focused, timeline view.
- Toggle via `ViewModeToggle` component; state persisted across navigation.

### Content model

The site is primarily JSON-driven:

- `src/data/home.json`
- `src/data/projects.json`
- `src/data/skills.json`
- `src/data/career.json`
- `src/data/education.json`
- `src/data/certifications.json`
- `src/data/testimonials.json`
- `src/data/socials.json`
- `src/data/routes.json` (nav/route registry)
- `src/data/blog.json`
- `src/data/blog-content.json` (blog post content)
- `src/data/privacy.md` (privacy page copy)

### API surfaces

- `src/app/api/chat/route.ts`: AI assistant endpoint with prioritized multi-provider cascade and model failover:
  1. Google Gemini (`gemini-2.5-flash`, `gemini-flash-latest`)
  2. Mistral AI (`codestral-latest`, `ministral-8b-latest`, `ministral-14b-latest`, `ministral-3b-latest`, `open-mistral-nemo`)
  3. OpenRouter Free (`nvidia/nemotron-3.5-lightning:free`, `nvidia/nemotron-3-super-120b-a12b:free`, `poolside/laguna-s-2.1:free`)
  4. Groq (`groq/compound-mini`, `groq/compound`, `qwen/qwen3.8-27b`, `qwen/qwen3.6-27b`, `allam-2-7b`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b`)
  5. GitHub Models (`gpt-4o-mini`, `Meta-Llama-3.1-8B-Instruct`, `Phi-3.5-mini-instruct`)
- `src/app/api/stats/route.ts`: visitor and pageview stats endpoint using official Vercel Web Analytics aggregate API (`/v1/query/web-analytics/visits/aggregate`).

## Tech Stack

| Layer | Stack |
| --- | --- |
| Framework | Next.js 14, React 18, App Router |
| Styling | Tailwind CSS, custom UI primitives |
| Motion | Framer Motion |
| Validation | Zod, React Hook Form |
| AI | `@google/generative-ai`, `groq-sdk`, `openai` (Mistral/OpenRouter/GitHub), Vercel AI streaming response format |
| Markdown | react-markdown |
| Analytics | Vercel Analytics, Vercel Speed Insights |
| Forms | Formspree |
| Deployment | Vercel |

## Setup

### Prerequisites

- Node.js 18+
- npm

### Install

```bash
git clone https://github.com/sahilbnsll/Portfolio.git
cd Portfolio
npm install
cp .env.example .env.local
```

### Environment Variables

Configure `.env.local` with one or more of the following keys:

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Recommended | Primary AI provider using Google Gemini (`gemini-2.5-flash`) |
| `MISTRAL_API_KEY` | Optional | Secondary AI failover using Mistral AI |
| `OPENROUTER_API_KEY` | Optional | Tertiary AI failover using verified free models |
| `GROQ_API_KEY` | Optional | High-speed AI failover using Groq |
| `GITHUB_MODELS_TOKEN` | Optional | Standby AI failover using GitHub Models |
| `VERCEL_API_TOKEN` | Optional | Enables visitor statistics in `src/app/api/stats/route.ts` |
| `VERCEL_PROJECT_ID` | Optional | Required with `VERCEL_API_TOKEN` for analytics querying |
| `VERCEL_TEAM_ID` | Optional | Required only if the Vercel project belongs to a team |
| `FORMSPREE_FORM_ID` | Recommended | Form ID used by the contact form and recruiter intake actions |
| `REVALIDATE_SECRET` | Optional | Secret token for on-demand ISR revalidation endpoints |

Optional Model Overrides:
You can also set `GEMINI_MODEL`, `MISTRAL_MODEL`, `OPENROUTER_MODEL`, `GROQ_MODEL`, or `GITHUB_MODEL` to pin a specific model without editing code.

Notes:

- If none of the AI keys are configured, the chat route gracefully degrades to a helpful portfolio introduction instead of crashing with HTTP 500.
- If Vercel analytics variables are missing, the stats widget safely falls back to a clean baseline.

### Local Development

```bash
npm run dev
```

Open `http://localhost:3000`.

### Production Checks

```bash
npm run typecheck   # tsc --noEmit
npm run lint
npm test
npm run build
npm run test:e2e    # needs the dev server on :3000 (or starts one)
npm run perf:budget # against `next start -p 3001`: home lab metrics vs perf-budget.json
```

There is no CI by choice: Vercel's build already runs the typecheck and lint on every push, and the tests above are run locally before pushing.

## Folder Structure

```text
src/
  app/
    api/
      chat/route.ts        # AI assistant streaming endpoint
      stats/route.ts        # Vercel Analytics aggregate endpoint
    architecture/page.tsx    # Redirects to /#architecture
    blog/
      [slug]/page.tsx
      layout.tsx
      page.tsx
    contact/
      layout.tsx
      page.tsx
    privacy/page.tsx
    projects/
      [slug]/page.tsx
      layout.tsx
      page.tsx
    resume/page.tsx
    error.tsx
    global-error.tsx
    not-found.tsx
    robots.ts
    sitemap.ts
    layout.tsx
    page.tsx
  components/
    ui/                      # Shared primitives (Button, Card, Badge, dialog, section-header, icon-button, collapsible, empty-state, Sonner toaster, ...) + blog8.tsx (featured-post layout) + contact-cards.tsx (copy email + morphing profile cards) + advanced-stats.tsx (visitor stats dashboard) + light-pull-theme-switcher.tsx (header theme switch) + segmented-control.tsx (sliding-pill tabs) + timeline-01.tsx (career timeline) + icon.tsx (Material Symbols) + contribution-skyline.tsx (canvas heat map / 3D skyline) + integration-card.tsx (hub-and-spoke card with animated beams)
    home/                     # HomePage.tsx (server) + islands.tsx (client islands)
    HeroMap.tsx               # Hero map: static picture first, live MapLibre map (ui/expand-map.tsx) on idle/interaction, IST clock
    LazyMount.tsx             # Mounts a heavy below-the-fold child as it nears the viewport, reserving its height until then
    InteractiveResume.tsx
    terminal/                 # TerminalWindow (macOS window), TrafficLights, TerminalOutput, useTerminalSession, TerminalHost (lazy), TerminalLauncher (home card)
    TerminalToggle.tsx        # Header button (icon only)
    ViewModeToggle.tsx
    SystemStatus.tsx
    SystemWalkthrough.tsx     # "cloud architecture & systems": step-through of the request path and delivery pipeline (content in src/data/architecture.ts)
    Projects.tsx
    ProjectCard.tsx           # Project card: one stretched link, 16:9 picture, kicker, stack list, hover lift (server component)
    Experience.tsx            # Work / Education timeline + dynamic heading (data → ui/timeline-01.tsx via src/lib/experience.ts)
    SkillsSection.tsx
    CoreSkillsExpertiseSection.tsx # "skills & expertise": the skill areas (from skills.json) as one bordered grid of cells, each opening a dialog
    skills/                   # SkillCloud (the dialog: detail panel + logo-cloud grid, Trace button per graph skill), SkillTile (logo or initials on a white plate)
    SkillsExplorer.tsx        # "skill dependencies" section: Explore / Graph segmented control
    SkillNavigator.tsx        # Step-by-step explorer built on the integration card
    SkillDependenciesGraph.tsx # d3-force graph rendered as React SVG
    GitHubActivitySection.tsx # "shipping cadence" section (#github)
    CertificationsSection.tsx # Certification cards: server component, CSS curtain reveal (.cert-curtain in globals.css)
    TestimonialsSection.tsx
    blog/                     # Blog index and article UI: PostCard, PostCover (generated cover art), PostMeta, BlogIndex (search + topics), CopyLinkButton
    AvailableForWorkBadge.tsx
    ContactForm.tsx            # Accessible single-column form: topic, name, email, message (Formspree)
    ProfileLinks.tsx           # Home hero contact row: copy email + GitHub/LinkedIn/Medium hover cards
    contact/                   # CalEmbed (Cal.com inline booking), LocalTime (live IST clock)
    Chat.tsx / ChatPanel.tsx / ChatMessages.tsx / ChatInput.tsx / ChatPrompts.tsx
    Header.tsx / Footer.tsx
    footer/                   # FooterWordmark (the drawn SAHIL / BANSAL name; geometry in src/lib/glyphs.ts)
    SwipeCards.tsx            # Hero photo deck (rules in src/lib/deck.ts, photos in src/data/photos.ts)
    SmoothCursor.tsx          # Site-wide spring arrow cursor that turns toward its travel direction, for fine pointers (mounted in Providers)
    Providers.tsx
    JsonLd.tsx
    StatsOverview.tsx
    AboutMe.tsx               # "why devops?": five cards, server component
    about/                    # Visuals: the small pictures in the "why devops?" cards (gauge, status strip, feedback loop, traffic chart, pipeline)
    philosophy/               # PhilosophyBento (the "engineering philosophy" bento: client island, plays a card's picture on scroll-in and pointer enter), visuals (the four pictures, animated by .ph-* in globals.css)
    CharacterReveal.tsx       # Hero greeting: letters drawn from a pseudo-element, full string once in an sr-only span
    ThemeToggle.tsx / ErrorBoundary.tsx / PageTransition.tsx   # ThemeToggle = pull-cord light + circular reveal
  contexts/
    ChatContext.tsx
    ViewModeContext.tsx
  data/
    blog.json
    blog-content.json
    career.json
    certifications.json
    education.json
    home.json
    philosophy.ts             # The four "engineering philosophy" principles (id, title, sentence)
    photos.ts                 # Hero deck photos: src, title, alt
    privacy.md
    projects.json
    routes.json
    skill-graph.json          # Skill map: nodes, connections, case-study links
    skills.json
    socials.json
    testimonials.json
  hooks/
    usePrefersReducedMotion.ts
    useSound.ts
  lib/
    actions.ts
    ai-prompt.ts             # System prompt for the embedded AI assistant
    blog-utils.ts
    blog.ts                   # Blog topics, typed posts, cover icons, UTC-safe dates, related posts
    deck.ts                   # Hero photo deck rules: wrap, pose, tilt, throw detection, fly target
    glyphs.ts                 # Footer name geometry: the letter shapes, shutter blades, layout, easing
    sparkline.ts              # Seeded line-chart series and SVG paths for the "why devops?" pictures
    github-contributions.ts   # Scrapes + validates the public GitHub contribution calendar (ISR 6h)
    lucide-icons.ts
    project-utils.ts
    schemas.ts                # Zod schemas for all data/*.json content
    skill-graph.ts            # Neighbours, routes, descriptions and case studies for the skill map
    skill-explore.ts          # Joins the skills dialogs to the skill map: nodeForSkill (exact name match), requestSkillExplore / showSkillGraph (scroll + `skill-explore` window event)
    logo-grid.ts              # Geometry of the skills "logo cloud": totalCells, fillerCount, hasJunction, initials (a vendor prefix is skipped)
    seo.ts                     # Person/WebSite JSON-LD + site constants
    scroll-activity.ts         # data-scrolling flag: pauses decorative motion while scrolling
    tool-icons.ts
    utils.ts
public/
  img/
  icons/
  sounds/
  Sahil_Bansal_Resume.pdf   # also served at /resume.pdf (rewrite in next.config.mjs)
```

### Terminal engine (`src/lib/terminal/`)

The shell is a pure module: `execute(line, env)` takes a command line and the working directory, history and browser facts, and returns lines to print plus effects for the UI (navigate, scroll, clear, close, theme). No DOM, no React, so every command is unit-tested in Node (`terminal.test.ts`).

- `commands.ts`: the command registry. `help` is generated from it, so what help says and what runs cannot drift (a test checks it).
- `fs.ts`: the virtual filesystem over the data files (home is `/Users/sahil`, names match case-insensitively like macOS).
- `shell.ts`: parsing (quotes, `&&`, `;`, `|`), aliases, "did you mean", and `execute`. `complete.ts`: Tab completion. `tools.ts`: the simulated DevOps tools. `highlight.ts`: command colouring and links in output.
- `src/components/terminal/useTerminalSession.ts` schedules it: paced output, simulated work with a spinner, Ctrl+C, history, and the auto-typed `neofetch` intro on first open.
- `src/contexts/TerminalContext.tsx` holds the window state (`closed | open | minimized`, maximized) and the `` Ctrl+` `` shortcut. Closing hides the window; the session lasts until the page is left.

To add a command: add it to `COMMANDS` in `commands.ts` (with `usage` and `summary`) and give it a test; `help` and Tab completion pick it up. To add a file to the filesystem, add a node in `fs.ts`.

## Key Design Decisions

- Server/client split on the home route:
  `src/app/page.tsx` owns metadata and JSON-LD, while `src/components/HomePageClient.tsx` owns interactive UI.
- JSON-driven portfolio content:
  projects, skills, career history, testimonials, and most home-page copy live outside components.
- Case-study-first portfolio structure:
  project pages carry detailed decision-making and delivery context instead of only screenshots and tag lists.
- Embedded AI assistant:
  common recruiter questions can be answered without forcing users to scan the entire site manually.
- Recruiter/engineer view model:
  the portfolio can present a narrative site experience or a denser resume-oriented view.

## Updating Content

### Add or edit a project

Update `src/data/projects.json`.

Each project supports:

- `name`, `slug`, `summary`, `description`
- `category`, `metrics`, `tags`, `image`, `links`
- optional `imageFit`: `"cover"` (default, fills the 16:9 card picture; for screenshots and diagrams) or `"contain"` (shows the picture whole on white with padding, and a logo hero without the browser frame on the case-study page; for logos)
- structured `detail` sections including:
  - `overview`
  - `problem`
  - `solution`
  - `tradeoffs`
  - `results`
  - `stackHighlights`
  - `beforeAfter`
  - `architecture`
  - `architectureMermaid`
  - `decisions`
  - `pipeline`
  - `incidents`

A short entry is fine: leave out whatever is not known. When a project has none of `decisions`, `architecture`, `pipeline` or `incidents`, the case-study page skips those four sections instead of printing placeholder sentences.

### Add or edit a blog post

Add an entry to `src/data/blog.json` with `title`, `description`, `date` (the real publish date, `YYYY-MM-DD`; Medium shows dates in UTC), `topic` (one of the ids in `src/lib/blog.ts`), `tags`, `readingTime`, `source` (`Medium`, `LinkedIn` or `Site`), `cover` (up to three icon keys: a key from `src/lib/tool-icons.ts` or `lucide:Name`) and `href`. Set `external: true` for Medium links. Mark one post `featured: true` to lead the blog page. In-site posts also need a markdown body in `src/data/blog-content.json`.

### Add or edit the skill map

Update `src/data/skill-graph.json`. A node has an `id`, a category (`language`, `platform`, `tool`, `outcome`), optional `label`, `iconKey` (key in `src/lib/tool-icons.ts`) or `lucide` icon name, and `projects` (case-study slugs). Add a link between two ids with a `strength` from 0 to 1; the explorer shows each node's eight strongest links. Its description and level come from `src/data/skills.json` (match the `skill` field if the names differ). Brand icons live in `public/icons/tools/`; file names are case-sensitive on Vercel.

### Add or edit skills

Update `src/data/skills.json`.

Skills are grouped under `categories[]`; each skill entry within a category should include:

- `name`
- `level` (0-100, optional: a skill without one shows no percentage or bar, sorts last in its dialog and is left out of the resume's core-skills chips)
- `description`

### Add or edit work experience

Update `src/data/career.json`.

Each company entry supports one or more positions with:

- `title`
- `start`
- `end` (omit for a current role — the timeline renders "Present" when absent)
- `description[]`

### Add or edit certifications

Update `src/data/certifications.json` with `name`, `organization`, `issueDate`, `credentialId`, `summary` (the one-line description shown on the card's reveal panel), `credentialUrl`, and `logo` (not used by the cards; the files it names are not in `public/img`). A new certification gets its logo and stripe colour from the `CERT_MARK` map in `CertificationsSection.tsx`, or an empty plate and a neutral stripe if it is not listed.

## Reliability Notes

- The chat endpoint implements a resilient two-tier cascade across 5 providers (Gemini, Mistral, OpenRouter, Groq, GitHub Models) with automatic model failover and helpful portfolio fallback responses.
- The stats endpoint queries Vercel Web Analytics aggregate endpoint with schema normalization and zero-baseline degradation.
- The GitHub skyline reads the public contribution calendar and cross-checks it against GitHub's own yearly total; on any mismatch or fetch failure the section is simply not rendered. Private contributions only appear if enabled in GitHub profile settings.
- The contact form depends on Formspree availability.
- All project data is parsed through Zod at runtime before project grids and case-study pages render.

## Future Improvements

- Replace remaining internal anchor tags with `next/link` for client-side navigation consistency.
- Add schema validation for `skills.json`, `education.json`, and `testimonials.json`.
- [Completed] Replaced unoptimized `<img>` usage across core skills and testimonials with `next/image` and CDN remote patterns.
- Reduce client bundle size by splitting large interactive surfaces. (The stats dashboard and the terminal window already load on open, and `styled-components` was removed in Oct 2026.)
- Move AI-assistant biography content from the hardcoded system prompt into shared structured data.
- Add view mode persistence to localStorage for cross-session preference retention.
- Enhance case study pages with interactive architecture diagrams.

## Testing

Modelled on Reactive Resume: unit tests for pure logic, end-to-end tests in a real browser.

```bash
npm test            # Vitest: src/**/*.test.ts (e.g. src/lib/experience.test.ts)
npm run test:e2e    # Playwright (Chromium): e2e/*.spec.ts; reuses the dev server on :3000 or starts one
```

Unit tests: 107 across 12 files. Hero deck: `src/lib/deck.test.ts` covers the pure rules and `e2e/deck.spec.ts` drives the deck in a browser (buttons, arrow keys and the live announcement, drag to throw, a nudge snaps back, only the nearest photos load, reduced motion, phone fit). Footer name: `src/lib/glyphs.test.ts` covers the geometry and `e2e/footer.spec.ts` checks the drawn words, the staggered rise, hover and click, the shutter following the pointer, no work while the pointer is away, the phone stack and reduced motion. Cursor: `e2e/cursor.spec.ts` (appears only after the first mouse move, follows the pointer and turns toward its travel direction, grows over links, fades out over text fields, presses in on click, ignores touch, and sits still with reduced motion). "Why devops?" cards: `src/lib/sparkline.test.ts` covers the chart maths (seeded series are deterministic and in range, follow their trend, map to the box, and make well-formed paths) and `e2e/about.spec.ts` covers the cards in a browser. Project cards: `e2e/project-cards.spec.ts` covers the cards in a browser. Skills & expertise: `src/lib/skill-explore.test.ts` covers the skill-to-graph-node match and the explore request, `src/lib/logo-grid.test.ts` covers the grid maths (whole rows and fillers, a "+" on every inner corner and none on the outer edge, and short initials in which no two logo-less tiles of one area match), and `e2e/skills.spec.ts` covers the grid and dialog in a browser. Engineering philosophy: `src/lib/philosophy.test.ts` checks the four principles (unique ids, the owner's titles unchanged), that every principle has a picture and no picture lacks one, and that the stylesheet defines every `ph-*` class the pictures use and its keyframes change only transform and opacity; `e2e/philosophy.spec.ts` covers the cards in a browser.

Terminal: `src/lib/terminal/terminal.test.ts` unit-tests the shell engine (commands, filesystem, completion, pipes, no help/command drift) and `e2e/terminal.spec.ts` drives the window in a real browser (traffic lights, focus return, keyboard, phone sheet, reduced motion, axe). Also covered: `e2e/a11y.spec.ts` runs axe-core (WCAG 2.2 AA) on seven routes in both themes and fails on serious or critical violations; `e2e/scroll.spec.ts` checks the scroll-linked moments and the theme-cord hint; `src/lib/skill-graph.test.ts` checks every skill is reachable and routed along real connections.

`src/lib/design-guard.test.ts` (Vitest) keeps the design system honest: it fails on raw Tailwind palette classes, Tailwind 4-only syntax, arbitrary pixel font sizes and `transition-all` (rules in `docs/DESIGN_SYSTEM.md`). `e2e/shell.spec.ts` covers the site shell (labelled `Primary`/`Mobile` nav landmarks, `aria-current`, the hero name present once, the menu button's expanded state, MapLibre CSS only on `/`). The experience suite covers the experience timeline (roles, durations, expand/collapse, keyboard tabs, dynamic heading, badges only naming tools from each role's text), the architecture walkthrough, the home page section order with unique ids, and a no-console-errors check.

## Credits

- Design system (palette, typography choices, motion tokens, interaction patterns), theme-switch approach, the Material Symbols subset and `public/sounds/switch-on.mp3` / `switch-off.mp3`: [Reactive Resume](https://github.com/AmruthPillai/Reactive-Resume) by Amruth Pillai, MIT License.
- Icons: [Material Symbols](https://fonts.google.com/icons) by Google, Apache License 2.0.
- Fonts: Hanken Grotesk and Newsreader (from Google Fonts, self-hosted, SIL Open Font License 1.1).
- Pull-cord mechanics adapted from 21st.dev "LightPullThemeSwitcher".

## License

Personal portfolio project. Reuse code patterns thoughtfully; do not present Sahil's personal branding or content as your own.
