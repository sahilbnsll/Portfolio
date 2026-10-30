import "./web-visuals.css";
import type { CSSProperties, ReactNode } from "react";
import { CalendarX, Check, Clock, Download, FileJson, ImageIcon, MapPin, QrCode, SearchX, Ticket, User, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Illustration, vars } from "@/components/projects/visual-kit";
import { getToolIcon } from "@/lib/tool-icons";

/**
 * "What I built" pictures for the Web Apps projects My Postcards and IAAF 2026 (FitPal's pictures
 * live in ops-visuals.tsx). Each one plays the core mechanism of the project as a short story (about
 * 3.5 s, once). They are ILLUSTRATIONS and say so on the panel: every name and number in them comes
 * from that project's entry in `src/data/projects.json`, and everything else is a generic placeholder
 * (grey bars for lines of text, dots, blank tiles for photos, a QR glyph).
 *
 * Like the other project pictures they are decorative (`aria-hidden` on the PlayCard panel), drawn
 * from theme tokens, and animated from CSS only (`.pvw-*` in `web-visuals.css`: transform and opacity,
 * while the panel has `data-play="true"`). At rest every element is in its final state. Positions use
 * layout and `left`/`top`, never Tailwind translate classes, on anything that animates.
 *
 * The file is split into one section per project (`// ── <slug> ──` markers). Timing goes through
 * `at()` and `vars()`, styling through class names, so `src/lib/web-visuals.test.ts` can check that
 * every number left in a section's text belongs to that project's entry.
 */

// ── shared ──────────────────────────────────────────────────────────────────────────────────────

/** Timing for one animated element: `--d` is its delay, `--t` its duration. */
const at = (d: string, t?: string): CSSProperties => vars(t ? { "--d": d, "--t": t } : { "--d": d });

const LABEL_CLASS = "font-mono text-micro tracking-widest text-muted-foreground";
const LABEL_TIGHT_CLASS = "font-mono text-micro text-muted-foreground";
const CARD_CLASS = "rounded-lg border border-border bg-card shadow-e1";
const CAPTION_FIRST_CLASS = "pvw-out";
const CAPTION_MIDDLE_CLASS = "pvw-blink";
const CAPTION_LAST_CLASS = "pvw-fade";

type Step = readonly [text: string, timing: CSSProperties];

/** The one-line caption under a picture: the first line fades out, middle lines come and go, the last one stays. */
function Caption({ steps }: { steps: readonly Step[] }) {
  const motion = (i: number) => (i === steps.length - 1 ? CAPTION_LAST_CLASS : i === 0 ? CAPTION_FIRST_CLASS : CAPTION_MIDDLE_CLASS);
  return (
    <p className="absolute inset-x-3 bottom-1.5 h-3.5 text-center font-mono text-micro text-muted-foreground">
      {steps.map(([text, timing], i) => (
        <span key={text} style={timing} className={`absolute inset-0 truncate ${motion(i)}`}>
          {text}
        </span>
      ))}
    </p>
  );
}

type Way = "right" | "left" | "down" | "up";
// Where the dot starts, and how far its full-size wrapper moves: the length of the wire it rides.
const HOP_DOT_CLASSES: Record<Way, string> = {
  right: "left-0 top-1/2 -ml-[3px] -mt-[3px]",
  left: "right-0 top-1/2 -mr-[3px] -mt-[3px]",
  down: "left-1/2 top-0 -ml-[3px] -mt-[3px]",
  up: "bottom-0 left-1/2 -mb-[3px] -ml-[3px]",
};
const HOP_DISTANCE_STYLES: Record<Way, CSSProperties> = {
  right: vars({ "--dx": "100%" }),
  left: vars({ "--dx": "-100%" }),
  down: vars({ "--dy": "100%" }),
  up: vars({ "--dy": "-100%" }),
};

/** A dot that runs the length of its (relative) parent in the given direction. */
function Hop({ timing, way = "right" }: { timing: CSSProperties; way?: Way }) {
  return (
    <span style={{ ...timing, ...HOP_DISTANCE_STYLES[way] }} className="pvw-travel pointer-events-none absolute inset-0">
      <span className={`absolute size-1.5 rounded-full bg-primary ${HOP_DOT_CLASSES[way]}`} />
    </span>
  );
}

/** A horizontal wire between two parts of a picture; each timing sends a dot along it. */
function Wire({ hops, way = "right", className = "" }: { hops: CSSProperties[]; way?: Way; className?: string }) {
  return (
    <span className={`relative block h-px bg-border ${className}`}>
      {hops.map((timing, i) => (
        <Hop key={i} timing={timing} way={way} />
      ))}
    </span>
  );
}

/** A vertical wire; each timing sends a dot up or down it. */
function Riser({ hops, className = "" }: { hops: { timing: CSSProperties; way: "up" | "down" }[]; className?: string }) {
  return (
    <span className={`relative mx-auto block w-px bg-border ${className}`}>
      {hops.map(({ timing, way }, i) => (
        <Hop key={i} timing={timing} way={way} />
      ))}
    </span>
  );
}

const FLASH_DEFAULT_CLASS = "ring-primary/50";

/** A ring that flashes around a box when something lands in it (`className` sets its colour). */
function Flash({ timing, className = FLASH_DEFAULT_CLASS }: { timing: CSSProperties; className?: string }) {
  return <span style={timing} className={`pvw-ring pointer-events-none absolute -inset-0.5 rounded-[0.6rem] ring-2 ${className}`} />;
}

/** A tool logo from `public/icons/tools` (see `getToolIcon`), drawn as a background so it needs no size attributes. */
function Logo({ tool, className }: { tool: string; className?: string }) {
  const url = getToolIcon(tool)?.url;
  return (
    <span
      style={url ? { backgroundImage: `url(${url})` } : undefined}
      className={`block shrink-0 bg-contain bg-center bg-no-repeat ${className ?? "size-3.5"}`}
    />
  );
}

/** A small round badge that pops onto the corner of a box: a check when it passed, a cross when it failed. */
function Verdict({ timing, ok }: { timing: CSSProperties; ok: boolean }) {
  const Icon = ok ? Check : X;
  return (
    <span
      style={timing}
      className={`pvw-pop absolute -right-1.5 -top-1.5 grid size-3.5 place-items-center rounded-full ${ok ? "bg-primary" : "bg-danger"}`}
    >
      <Icon className="size-2.5 text-primary-foreground [stroke-width:3]" />
    </span>
  );
}

// Panels are 246px to 575px wide (one column on phones, two from `sm`), so every picture is laid out
// for 246px first: short labels, `min-w-0` boxes, and `sm:max-md:` classes that tighten the narrowest
// two-column panels. Nothing is cut short at any width.

// ── mypostcards ─────────────────────────────────────────────────────────────────────────────────

// Three postcard entries (a JSON file and its photo) go through the validator; the third one fails.
const PC_FILES = [
  { key: "first", ok: true, badge: at("2s") },
  { key: "second", ok: true, badge: at("2.2s") },
  { key: "third", ok: false, badge: at("2.4s") },
];
const PC_FILE_BAR_CLASSES = ["w-full", "w-3/4", "w-5/6"];
// What build-content.mjs checks (projects.json, Content Pipeline); the missing alt text is the mistake.
const PC_CHECKS = [
  { name: "slugs", ok: true },
  { name: "references", ok: true },
  { name: "alt text", ok: false },
  { name: "unknown fields", ok: true },
  { name: "photo exists", ok: true },
];

/** Every postcard is a JSON file; the build checks each entry and photo, and a mistake stops it with the file and the fix. */
function PostcardsValidate() {
  return (
    <div className="relative flex h-full flex-col justify-center gap-2 px-4 pb-6 pt-5">
      <div className="flex items-center gap-1.5">
        <div className="w-[5.25rem] shrink-0 sm:max-md:w-[3.75rem]">
          <p className={`truncate ${LABEL_CLASS}`}>content</p>
          <div className="mt-1.5 space-y-1">
            {PC_FILES.map((f, i) => (
              <span key={f.key} style={at(`${i * 0.1}s`)} className={`pvw-pop relative flex items-center gap-1 px-1 py-0.5 ${CARD_CLASS}`}>
                <FileJson className="size-3 shrink-0 text-accent-text" />
                <span className={`h-1.5 min-w-0 rounded-sm bg-muted-foreground/30 sm:max-md:hidden ${PC_FILE_BAR_CLASSES[i]}`} />
                <ImageIcon className="size-3 shrink-0 text-muted-foreground" />
                <Verdict timing={f.badge} ok={f.ok} />
              </span>
            ))}
          </div>
        </div>

        <Wire hops={PC_FILES.map((_, i) => at(`${0.3 + i * 0.2}s`, "0.5s"))} className="w-4 shrink-0 sm:max-md:w-3" />

        <div className={`min-w-0 max-w-[11rem] flex-1 p-1.5 ${CARD_CLASS}`}>
          <p className="truncate font-mono text-micro text-foreground">
            <span className="sm:max-md:hidden">build-content.mjs</span>
            <span className="hidden sm:max-md:inline">validate</span>
          </p>
          <div className="relative mt-1 space-y-0.5">
            {PC_CHECKS.map((c, i) => (
              <p key={c.name} className="relative flex items-center gap-1 whitespace-nowrap font-mono text-micro text-muted-foreground">
                <span className="relative size-3 shrink-0 rounded-full bg-muted">
                  <span
                    style={at(`${0.9 + i * 0.2}s`)}
                    className={`pvw-pop absolute inset-0 grid place-items-center rounded-full ${c.ok ? "bg-primary" : "bg-danger"}`}
                  >
                    {c.ok ? (
                      <Check className="size-2 text-primary-foreground [stroke-width:3]" />
                    ) : (
                      <X className="size-2 text-primary-foreground [stroke-width:3]" />
                    )}
                  </span>
                </span>
                <span className={c.ok ? "" : "text-danger-text"}>{c.name}</span>
                {!c.ok && <Flash timing={at(`${0.9 + i * 0.2}s`)} className="ring-danger/50" />}
              </p>
            ))}
            {/* The validator reads down the list. */}
            <span style={{ ...at("0.8s", "1.1s"), ...vars({ "--dy": "100%" }) }} className="pvw-travel pointer-events-none absolute inset-0">
              <span className="absolute inset-x-0 top-0 h-px bg-primary" />
            </span>
          </div>
        </div>
      </div>

      {/* The build stops, naming the file and the fix. */}
      <div
        style={at("2.7s")}
        className="pvw-pop flex items-center gap-1.5 rounded-md border border-danger/40 bg-danger-soft px-1.5 py-0.5 font-mono text-micro text-danger-text"
      >
        <X className="size-3 shrink-0 [stroke-width:3]" />
        <span className="shrink-0">stopped</span>
        <FileJson className="size-3 shrink-0" />
        <span className="h-1.5 w-8 min-w-0 shrink rounded-sm bg-danger/30" />
        <span className="shrink-0">fix</span>
        <span className="h-1.5 min-w-0 flex-1 rounded-sm bg-danger/30" />
      </div>

      <Caption
        steps={[
          ["every postcard is a JSON file", at("0s", "1.1s")],
          ["each entry and photo checked", at("1s", "1.6s")],
          ["stops with the file and the fix", at("2.6s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

// Placeholder photo tiles (tints only) and where each photo's GPS puts its pin on the map.
const PC_PHOTO_CLASSES = ["bg-primary/20", "bg-warn/20", "bg-muted"];
const PC_PIN_CLASSES = ["left-[24%] top-[30%]", "left-[55%] top-[22%]", "left-[70%] top-[58%]"];
const PC_NEW_PIN_CLASS = "left-[38%] top-[64%]";

/** One photo: a blank tile with a GPS pin on its corner (the photograph's own location). */
function Photo({ timing, gps, tintClass, fresh }: { timing: CSSProperties; gps: CSSProperties; tintClass: string; fresh?: boolean }) {
  return (
    <span
      style={timing}
      className={`pvw-pop relative grid size-9 place-items-center rounded-md border ${tintClass} ${fresh ? "border-primary/60" : "border-border"}`}
    >
      <ImageIcon className={`size-3.5 ${fresh ? "text-accent-text" : "text-muted-foreground"}`} />
      <span style={gps} className="pvw-pop absolute -bottom-1 -right-1 grid size-3.5 place-items-center rounded-full border border-border bg-card">
        <MapPin className="size-2.5 text-accent-text" />
      </span>
    </span>
  );
}

/** A pin on the map. */
function Pin({ timing, posClass, fresh }: { timing: CSSProperties; posClass: string; fresh?: boolean }) {
  return (
    <span style={timing} className={`pvw-pop absolute -ml-[7px] -mt-[12px] ${posClass}`}>
      <MapPin className={`size-3.5 ${fresh ? "fill-accent-soft text-primary" : "text-accent-text"} [stroke-width:2.5]`} />
    </span>
  );
}

/** Each photo's own GPS puts a place and a pin on the map; a new postcard adds its own. */
function PostcardsPlaces() {
  return (
    <div className="relative flex h-full items-center justify-center gap-2 px-4 pb-6 pt-5 sm:max-md:gap-1.5">
      <div className="shrink-0">
        <p className={LABEL_CLASS}>photos</p>
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          {PC_PHOTO_CLASSES.map((tint, i) => (
            <Photo key={tint} tintClass={tint} timing={at(`${0.1 + i * 0.1}s`)} gps={at(`${0.5 + i * 0.15}s`)} />
          ))}
          <Photo fresh tintClass="bg-accent-soft" timing={at("2.3s")} gps={at("2.6s")} />
        </div>
      </div>

      <Wire
        hops={[...PC_PIN_CLASSES.map((_, i) => at(`${1 + i * 0.25}s`, "0.5s")), at("2.8s", "0.5s")]}
        className="mt-4 w-5 shrink-0 sm:max-md:w-3"
      />

      <div className="min-w-0 max-w-[13rem] flex-1">
        <p className={LABEL_CLASS}>places</p>
        <div className="relative mt-1.5 h-[5.25rem] overflow-hidden rounded-lg border border-border bg-card shadow-e1">
          {/* A blank map: a few faint grid lines. */}
          <span className="absolute inset-x-0 top-1/3 h-px bg-border" />
          <span className="absolute inset-x-0 top-2/3 h-px bg-border" />
          <span className="absolute inset-y-0 left-1/3 w-px bg-border" />
          <span className="absolute inset-y-0 left-2/3 w-px bg-border" />
          {PC_PIN_CLASSES.map((pos, i) => (
            <Pin key={pos} posClass={pos} timing={at(`${1.5 + i * 0.25}s`)} />
          ))}
          <span className={`absolute ${PC_NEW_PIN_CLASS}`}>
            <span style={at("3.3s")} className="pvw-ring absolute -left-2.5 -top-3.5 size-5 rounded-full ring-2 ring-primary/50" />
          </span>
          <Pin fresh posClass={PC_NEW_PIN_CLASS} timing={at("3.3s")} />
          <span className="absolute bottom-0.5 right-1 font-mono text-micro text-muted-foreground/80">OpenStreetMap</span>
        </div>
      </div>

      <Caption
        steps={[
          ["each photo carries its own GPS", at("0s", "1.2s")],
          ["places and pins come from it", at("1.1s", "1.9s")],
          ["a new postcard adds its place", at("2.9s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

// Where the globe's pins sit (placeholders: one per place, not the real map).
const PC_GLOBE_PIN_CLASSES = [
  "left-[30%] top-[28%]",
  "left-[52%] top-[20%]",
  "left-[66%] top-[38%]",
  "left-[44%] top-[46%]",
  "left-[24%] top-[56%]",
  "left-[60%] top-[64%]",
  "left-[76%] top-[52%]",
  "left-[40%] top-[74%]",
];

/**
 * The WebGL globe pins every place; its frame cost was 14.3 ms (re-styling the whole page every
 * frame) and one fix made it 0.2 ms. The two bars share one scale: the "after" bar is 0.2 / 14.3 of
 * the "before" one.
 */
function PostcardsGlobe() {
  return (
    <div className="relative flex h-full items-center justify-center gap-4 px-4 pb-6 pt-5 sm:max-md:gap-3">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-full border border-primary/40 bg-accent-soft/60 shadow-e1 sm:max-md:size-20">
        {/* Meridians and parallels. */}
        <span className="absolute inset-y-0 left-1/4 right-1/4 rounded-[50%] border border-primary/20" />
        <span className="absolute inset-y-0 left-[42%] right-[42%] rounded-[50%] border border-primary/20" />
        <span className="absolute inset-x-0 top-1/3 h-px bg-primary/20" />
        <span className="absolute inset-x-0 top-2/3 h-px bg-primary/20" />
        {PC_GLOBE_PIN_CLASSES.map((pos, i) => (
          <span
            key={pos}
            style={at(`${0.1 + i * 0.1}s`)}
            className={`pvw-pop absolute -ml-[3px] -mt-[3px] size-1.5 rounded-full bg-primary ring-2 ring-primary/25 ${pos}`}
          />
        ))}
      </div>

      <div className="min-w-0 max-w-[12rem] flex-1">
        <p className={`truncate ${LABEL_CLASS}`}>frame cost</p>
        <div className="mt-2">
          <p className="flex items-center justify-between gap-1 font-mono text-micro text-muted-foreground">
            <span>before</span>
            <span style={at("2.1s")} className="pvw-pop text-warn-text">
              14.3 ms
            </span>
          </p>
          <span className="relative mt-1 block h-1.5 rounded-full bg-muted">
            <span style={at("1s", "1.1s")} className="pvw-grow absolute inset-0 rounded-full bg-warn" />
          </span>
        </div>
        <div className="mt-2.5">
          <p className="flex items-center justify-between gap-1 font-mono text-micro text-muted-foreground">
            <span>after</span>
            <span style={at("3.1s")} className="pvw-pop rounded bg-accent-soft px-1 text-accent-text">
              0.2 ms
            </span>
          </p>
          <span className="relative mt-1 block h-1.5 rounded-full bg-muted">
            <span style={{ width: "1.4%", ...at("2.9s", "0.3s") }} className="pvw-grow absolute inset-y-0 left-0 min-w-[3px] rounded-full bg-primary" />
          </span>
        </div>
      </div>

      <Caption
        steps={[
          ["a WebGL globe pins every place", at("0s", "1.3s")],
          ["before: re-styling every frame", at("1.2s", "1.6s")],
          ["one fix: 0.2 ms a frame", at("2.8s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

// ── iaaf-2026 ───────────────────────────────────────────────────────────────────────────────────

/** A gate phone or a guest's phone: a phone-shaped card. */
function Phone({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`relative shrink-0 rounded-[0.875rem] border-2 border-border bg-card p-1.5 shadow-e1 ${className}`}>{children}</div>;
}

/** The camera's view of a pass: a QR in a dashed frame; each timing sweeps a scan line down it. */
function Viewfinder({ scans, className = "" }: { scans: CSSProperties[]; className?: string }) {
  return (
    <span className={`relative grid place-items-center rounded-md border border-dashed border-primary/50 bg-secondary ${className}`}>
      <QrCode className="size-7 text-foreground/80" />
      {scans.map((timing, i) => (
        <span key={i} style={{ ...timing, ...vars({ "--dy": "100%" }) }} className="pvw-travel pointer-events-none absolute inset-0">
          <span className="absolute inset-x-0.5 top-0 h-px bg-primary" />
        </span>
      ))}
    </span>
  );
}

const IAAF_GUEST_KEYS = ["first", "second", "third", "fourth"]; // up to 4 guests per pass
const IAAF_PARTY_KEYS = ["first", "second"]; // the party this guest picks (placeholder)
const IAAF_PASS_KEYS = ["a", "b", "c", "d", "e", "f"]; // the pass number's characters (placeholders)
const IAAF_TYPING = at("0.3s", "1.2s"); // the name in the field and on the ticket grow together

/** The guest types a name (the ticket redraws as they type), picks party size and evening, and one tap issues and downloads the pass. */
function IaafEpass() {
  return (
    <div className="relative flex h-full items-center justify-center gap-2.5 px-4 pb-6 pt-5 sm:max-md:gap-1.5">
      <div className="w-[7rem] shrink-0 space-y-1.5 sm:max-md:w-[5.75rem]">
        <div>
          <p className={LABEL_TIGHT_CLASS}>name</p>
          <span className="mt-0.5 flex h-4 items-center rounded-md border border-primary/40 bg-card px-1">
            <span style={IAAF_TYPING} className="pvw-type block h-1.5 w-4/5 rounded-sm bg-foreground/50" />
          </span>
        </div>
        <div className="flex items-center justify-between gap-1">
          <p className={LABEL_TIGHT_CLASS}>guests</p>
          <span className="flex">
            {IAAF_GUEST_KEYS.map((k, i) => (
              <span key={k} className="relative">
                <User className="size-3 text-muted-foreground/50" />
                {IAAF_PARTY_KEYS.includes(k) && <User style={at(`${1.6 + i * 0.15}s`)} className="pvw-pop absolute inset-0 size-3 text-accent-text" />}
              </span>
            ))}
          </span>
        </div>
        <div className="flex items-center justify-between gap-1">
          <p className={LABEL_TIGHT_CLASS}>evening</p>
          <span className="flex gap-0.5 font-mono text-micro">
            <span className="relative rounded border border-border px-0.5 text-muted-foreground">
              25
              <span style={at("2s")} className="pvw-pop absolute -inset-px grid place-items-center rounded bg-primary text-primary-foreground">
                25
              </span>
            </span>
            <span className="rounded border border-border px-0.5 text-muted-foreground">26</span>
          </span>
        </div>
        <span
          style={at("2.4s")}
          className="pvw-press flex items-center justify-center gap-1 rounded-md bg-primary py-0.5 font-mono text-micro text-primary-foreground"
        >
          <Download className="size-3 shrink-0" />
          e-pass
        </span>
      </div>

      {/* The ticket, drawn after the printed one. */}
      <div className="relative min-w-0 max-w-[10rem] flex-1 rounded-lg border border-primary/40 bg-card shadow-e1">
        <div className="flex items-center justify-between gap-1 border-b border-dashed border-border px-1.5 py-1">
          <span className="truncate font-mono text-micro font-semibold text-accent-text">IAAF26</span>
          <Ticket className="size-3 shrink-0 text-muted-foreground" />
        </div>
        <span className="absolute -left-1 top-[1.1rem] size-2 rounded-full border border-border bg-secondary" />
        <span className="absolute -right-1 top-[1.1rem] size-2 rounded-full border border-border bg-secondary" />
        <div className="flex items-start gap-1.5 p-1.5">
          <div className="min-w-0 flex-1 space-y-1">
            <span style={IAAF_TYPING} className="pvw-type block h-1.5 w-full rounded-sm bg-foreground/60" />
            <span className="flex">
              {IAAF_PARTY_KEYS.map((k, i) => (
                <User key={k} style={at(`${1.6 + i * 0.15}s`)} className="pvw-pop size-3 text-accent-text" />
              ))}
            </span>
            <span style={at("2s")} className="pvw-pop block w-fit rounded bg-accent-soft px-0.5 font-mono text-micro text-accent-text">
              25
            </span>
          </div>
          <span style={at("2.9s")} className="pvw-pop grid size-8 shrink-0 place-items-center rounded-sm border border-border bg-background">
            <QrCode className="size-6 text-foreground" />
          </span>
        </div>
        <p style={at("2.7s")} className="pvw-slide flex items-center gap-px px-1.5 pb-1.5 font-mono text-micro text-foreground">
          RWS26-
          {IAAF_PASS_KEYS.map((k) => (
            <span key={k} className="h-1.5 w-1 rounded-[1px] bg-muted-foreground/45" />
          ))}
        </p>
        <span
          style={at("3.3s")}
          className="pvw-pop absolute -bottom-2 -right-2 grid size-5 place-items-center rounded-full border border-primary/50 bg-card text-accent-text shadow-e1"
        >
          <Download className="size-3" />
        </span>
      </div>

      <Caption
        steps={[
          ["the ticket redraws live", at("0s", "1.5s")],
          ["one tap issues a pass number", at("1.4s", "1.7s")],
          ["…and downloads the pass", at("3s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

type Tone = "ok" | "warn" | "bad";
const TONE_CLASSES: Record<Tone, string> = {
  ok: "text-accent-text",
  warn: "text-warn-text",
  bad: "text-danger-text",
};

// The four verdicts (feature text), in the order the scans below return them: "valid" comes last and stays.
const IAAF_VERDICTS: { key: string; label: string; Icon: LucideIcon; tone: Tone; scan: CSSProperties; hop: CSSProperties; lit: CSSProperties }[] = [
  { key: "already", label: "already in", Icon: Clock, tone: "warn", scan: at("0.2s", "0.5s"), hop: at("0.7s", "0.35s"), lit: at("1s", "0.7s") },
  { key: "tonight", label: "not tonight", Icon: CalendarX, tone: "warn", scan: at("0.95s", "0.5s"), hop: at("1.45s", "0.35s"), lit: at("1.75s", "0.7s") },
  { key: "missing", label: "not found", Icon: SearchX, tone: "bad", scan: at("1.7s", "0.5s"), hop: at("2.2s", "0.35s"), lit: at("2.5s", "0.7s") },
  { key: "valid", label: "valid", Icon: Check, tone: "ok", scan: at("2.45s", "0.5s"), hop: at("2.95s", "0.35s"), lit: at("3.25s") },
];
const IAAF_LIST_ORDER = ["valid", "already", "tonight", "missing"];

/** Staff scan the pass's QR with the phone camera and get one verdict for that guest. */
function IaafGate() {
  const rows = IAAF_LIST_ORDER.map((key) => IAAF_VERDICTS.find((v) => v.key === key)!);
  return (
    <div className="relative flex h-full items-center justify-center gap-2 px-4 pb-6 pt-5 sm:max-md:gap-1.5">
      <Phone className="w-[4.75rem]">
        <p className={`truncate ${LABEL_TIGHT_CLASS}`}>gate</p>
        <Viewfinder scans={IAAF_VERDICTS.map((v) => v.scan)} className="mt-1 h-12" />
      </Phone>

      <Wire hops={IAAF_VERDICTS.map((v) => v.hop)} className="w-5 shrink-0 sm:max-md:w-3" />

      <div className="min-w-0 max-w-[9.5rem] flex-1 space-y-1">
        {rows.map((v) => (
          <div key={v.key} className={`relative flex items-center gap-1 px-1.5 py-0.5 ${CARD_CLASS}`}>
            <v.Icon className={`size-3 shrink-0 ${TONE_CLASSES[v.tone]} [stroke-width:2.5]`} />
            <span className="truncate font-mono text-micro text-foreground">{v.label}</span>
            {v.key === "valid" ? (
              <span style={v.lit} className="pvw-pop pointer-events-none absolute -inset-0.5 rounded-[0.6rem] ring-2 ring-primary/60" />
            ) : (
              <Flash timing={v.lit} className={v.tone === "bad" ? "ring-danger/50" : "ring-warn/50"} />
            )}
          </div>
        ))}
      </div>

      <Caption
        steps={[
          ["a phone camera scans the QR", at("0s", "1.6s")],
          ["one clear verdict per guest", at("1.5s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

// Two gate phones scan the same pass in the same second; the database admits it once.
const IAAF_GATES = [
  { key: "first", ok: true, back: at("1.6s", "0.4s"), qr: at("0s", "2s"), shown: at("2s") },
  { key: "second", ok: false, back: at("1.9s", "0.4s"), qr: at("0s", "2.3s"), shown: at("2.3s") },
];
const IAAF_SEND = at("0.6s", "0.45s");

/** Check-in is one conditional update: the first phone gets "valid", the second "already checked in". */
function IaafOnce() {
  return (
    <div className="relative flex h-full flex-col items-center justify-center px-4 pb-6 pt-5">
      <div className={`relative w-full max-w-[16rem] p-1.5 ${CARD_CLASS}`}>
        <Flash timing={at("1.05s")} />
        <p className="flex flex-wrap items-center justify-between gap-x-1.5 font-mono text-micro">
          <span className="flex items-center gap-1 text-foreground">
            <Logo tool="Supabase" />
            Supabase
          </span>
          <span className="text-muted-foreground">conditional update</span>
        </p>
        <span className="mt-1 flex items-center gap-1">
          <Ticket className="size-3 shrink-0 text-muted-foreground" />
          <span className="h-1.5 min-w-0 flex-1 rounded-sm bg-muted" />
          <span style={at("1.2s")} className="pvw-pop flex shrink-0 items-center gap-0.5 rounded bg-accent-soft px-1 font-mono text-micro text-accent-text">
            <Check className="size-2.5 [stroke-width:3]" />
            admitted
          </span>
        </span>
      </div>

      <div className="flex w-full max-w-[16rem] justify-between">
        {IAAF_GATES.map((g) => (
          <div key={g.key} className="flex w-[5.75rem] flex-col items-center">
            <Riser
              hops={[
                { timing: IAAF_SEND, way: "up" },
                { timing: g.back, way: "down" },
              ]}
              className="h-3.5"
            />
            <Phone className="w-full">
              <div className="relative h-11">
                <span style={g.qr} className="pvw-out absolute inset-0 grid place-items-center">
                  <Viewfinder scans={[at("0.1s", "0.45s")]} className="h-full w-11" />
                </span>
                <span
                  style={g.shown}
                  className={`pvw-pop absolute inset-0 flex flex-col items-center justify-center rounded-md text-center font-mono text-micro leading-tight ${
                    g.ok ? "bg-accent-soft text-accent-text" : "bg-warn-soft text-warn-text"
                  }`}
                >
                  {g.ok ? <Check className="size-3.5 [stroke-width:3]" /> : <Clock className="size-3.5 [stroke-width:2.5]" />}
                  {g.ok ? "valid" : "already checked in"}
                </span>
              </div>
            </Phone>
          </div>
        ))}
      </div>

      <Caption
        steps={[
          ["two phones scan one pass", at("0s", "1.3s")],
          ["one conditional update", at("1.2s", "1.4s")],
          ["admitted exactly once", at("2.5s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

// ── registry ────────────────────────────────────────────────────────────────────────────────────

export const WEB_VISUALS: Record<string, () => JSX.Element> = {
  "mypostcards-validate": PostcardsValidate,
  "mypostcards-places": PostcardsPlaces,
  "mypostcards-globe": PostcardsGlobe,
  "iaaf-epass": IaafEpass,
  "iaaf-gate": IaafGate,
  "iaaf-once": IaafOnce,
};
