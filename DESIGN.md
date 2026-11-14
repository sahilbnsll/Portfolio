# Design: the control room

Sahil Bansal's portfolio is a DevOps and platform engineer's site. It looks and behaves like the
instrument panel of a well-run production system: calm, precise, alive, and obviously built by
someone who ships reliable infrastructure. References: Awwwards 3D sites (Anduril, Zen Obasi,
Ferayna, Konk, North) and Dribbble isometric system scenes (Apiant, NASA telemetry).

## Principles

1. **Show the work running.** Prefer a thing the visitor can operate (ship a deploy, trace a
   request, drag the skill map) over a description of it.
2. **One signal colour.** Graphite neutrals carry everything; Lush Forest green means "healthy,
   live, chosen". Red and amber appear only for real incident states.
3. **Instruments, not cards.** Sections are framed by hairlines, corner brackets and readouts.
   Cards appear only where a thing is an object (a project, a post). Never nest cards.
4. **Heavy type, quiet data.** Headlines are the grotesk set heavy and tight. Monospace is for
   real data: timestamps, durations, commands, counters. Never as decoration.
5. **One authored moment per section.** A single strong motion, not every element animating.

## Tokens (src/app/globals.css)

- Neutrals: graphite. Light `#F3F3F0` background, `#FBFBF9` card, `#DCDCD7` border, `#111113` ink.
  Dark `#09090B` background, `#111114` card, `#24242A` border, `#EDEDEA` ink.
- Accent: `--primary` `#2E6F40` (light) / `#6FC082` (dark); `--accent-soft` and `--accent-text`
  for tinted surfaces and text on them. Status: `--danger`, `--warn` only for incident states.
- Type: Hanken Grotesk for everything. Display (`.title`, `.font-serif`): weight 650, tracking
  -0.035 to -0.04em, line height 0.95 to 1.08. Body 15 to 16 px, 1.6 to 1.75. Labels: 11 px,
  uppercase, tracking 0.14em, muted. Data: mono, tabular numerals.
- Radius: pills for actions (`rounded-full`), 12 to 16 px for objects, 24 px for consoles.
- Depth: `shadow-e1` to `shadow-e3`, always offset and soft. A primary action may carry a soft
  accent glow below it.
- Motion: Lenis inertial scroll on desktop; ease `cubic-bezier(0.22, 1, 0.36, 1)`; 120 to 320 ms
  for UI; reduced motion turns everything decorative off.

## Components

- **Section header:** heading (no eyebrow), one-line description, optional action on the right.
- **HUD frame:** corner brackets on the viewport (wide screens) and on consoles; readouts sit in
  corners as label over value.
- **Console:** a framed instrument with a status bar on top (state pill, context, actions), a
  primary visual, and a readout column. Example: "ship a change" (InfraHub).
- **Readout:** small uppercase label over a large tabular value.
- **Buttons:** primary is a filled green pill; secondary an outlined pill; ghost for tertiary.

## Layout

- Content width 64rem; consoles and media may break out to 72rem on wide screens.
- Every page works from 320 px to 2560 px with no sideways scroll; touch targets at least 40 px.
- The page guide (right rail) and HUD corners show on wide screens only.
