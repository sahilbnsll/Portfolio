import "./automation-visuals.css";
import type { CSSProperties, ReactNode } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Container,
  Cookie,
  FileText,
  ImageIcon,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  Upload,
} from "lucide-react";
import { Illustration, vars } from "@/components/projects/visual-kit";
import { getToolIcon } from "@/lib/tool-icons";

/**
 * "What I built" pictures for the Automation & AI projects: LumaCV, Claude Superpack, the Naukri bot
 * and the LinkedIn content pipeline (zabesync). Each one plays the core mechanism of the project as a
 * short story (about 3.5 s, once). They are ILLUSTRATIONS and say so on the panel: every name and
 * number in them comes from that project's entry in `src/data/projects.json`, and everything else is
 * a generic placeholder (grey bars for lines of text, dots, blank cards).
 *
 * Like the JSM and philosophy pictures they are decorative (`aria-hidden` on the wrapper), drawn
 * from theme tokens, and animated from CSS only (`.pva-*` in `automation-visuals.css`: transform and
 * opacity, while the wrapper has `data-play="true"`). At rest every element is in its final state.
 * Positions use layout and `left`/`top`, never Tailwind translate classes, on anything that animates.
 *
 * The file is split into one section per project (`// ── <slug> ──` markers). Timing goes through
 * `at()` and `vars()`, styling through class names, so `src/lib/automation-visuals.test.ts` can check
 * that every number left in a section's text belongs to that project's entry.
 */

// ── shared ──────────────────────────────────────────────────────────────────────────────────────

/** Timing for one animated element: `--d` is its delay, `--t` its duration. */
const at = (d: string, t?: string): CSSProperties => vars(t ? { "--d": d, "--t": t } : { "--d": d });

const LABEL_CLASS = "font-mono text-micro tracking-widest text-muted-foreground";
const LABEL_TIGHT_CLASS = "font-mono text-micro text-muted-foreground";
const CARD_CLASS = "rounded-lg border border-border bg-card shadow-e1";
const CHIP_CLASS = "flex items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-micro text-foreground shadow-e1";
const CAPTION_FIRST_CLASS = "pva-out";
const CAPTION_MIDDLE_CLASS = "pva-blink";
const CAPTION_LAST_CLASS = "pva-fade";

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

/** A dot that runs the length of its (relative) parent: left to right, or top to bottom with `down`. */
function Hop({ timing, down }: { timing: CSSProperties; down?: boolean }) {
  return (
    <span style={{ ...timing, ...vars(down ? { "--dy": "100%" } : { "--dx": "100%" }) }} className="pva-travel pointer-events-none absolute inset-0">
      <span className={`absolute -ml-[3px] -mt-[3px] size-1.5 rounded-full bg-primary ${down ? "left-1/2 top-0" : "left-0 top-1/2"}`} />
    </span>
  );
}

/** An arrow between two parts of a picture, with a dot that crosses it. */
function Arrow({ timing }: { timing: CSSProperties }) {
  return (
    <span className="relative grid h-3 w-4 shrink-0 place-items-center">
      <ChevronRight className="size-3.5 text-muted-foreground" />
      <Hop timing={timing} />
    </span>
  );
}

/** A tool logo from `public/icons/tools` (see `getToolIcon`), drawn as a background so it needs no size attributes. */
function Logo({ tool, className }: { tool: string; className?: string }) {
  const url = getToolIcon(tool)?.url;
  return (
    <span
      style={url ? { backgroundImage: `url(${url})` } : undefined}
      className={`block shrink-0 bg-contain bg-center bg-no-repeat ${className ?? "size-4"}`}
    />
  );
}

/** A small round check that pops onto the corner of a node when its step is done. */
function DoneBadge({ timing }: { timing: CSSProperties }) {
  return (
    <span style={timing} className="pva-pop absolute -right-1.5 -top-1.5 grid size-3.5 place-items-center rounded-full bg-primary">
      <Check className="size-2.5 text-primary-foreground" />
    </span>
  );
}

// ── lumacv ──────────────────────────────────────────────────────────────────────────────────────

const LUMA_LINE_CLASSES = ["w-full", "w-4/5", "w-3/5"];
const LUMA_KEYWORD_CLASSES = ["w-4", "w-3", "w-5"];

/** A resume and a job description go in; the bullets are tailored to the JD; a non-AI keyword match scores it. */
function LumacvTailor() {
  return (
    <div className="relative flex h-full items-center gap-1.5 px-4 pb-6 pt-6">
      <div className="flex w-[38%] shrink-0 flex-col gap-1.5">
        <div style={at("0.1s")} className={`pva-pop p-2 ${CARD_CLASS}`}>
          <p className={LABEL_CLASS}>resume</p>
          <div className="mt-1.5 space-y-1">
            {LUMA_LINE_CLASSES.map((w) => (
              <span key={w} className={`block h-1.5 rounded-sm bg-muted-foreground/25 ${w}`} />
            ))}
          </div>
        </div>
        <div style={at("0.3s")} className={`pva-pop p-2 ${CARD_CLASS}`}>
          <p className={LABEL_CLASS}>JD</p>
          <div className="mt-1.5 flex gap-1">
            {LUMA_KEYWORD_CLASSES.map((w) => (
              <span key={w} className={`h-1.5 rounded-sm bg-primary/45 ${w}`} />
            ))}
          </div>
          <span className="mt-1 block h-1.5 w-4/5 rounded-sm bg-muted-foreground/25" />
        </div>
      </div>

      <Arrow timing={at("0.7s", "0.5s")} />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="rounded-lg border border-primary/40 bg-card p-2 shadow-e1">
          <p className={LABEL_CLASS}>tailored</p>
          <div className="mt-1.5 space-y-1">
            {LUMA_LINE_CLASSES.map((w, i) => (
              <span key={w} className={`relative block h-1.5 overflow-hidden rounded-sm bg-muted-foreground/25 ${w}`}>
                <span style={at(`${1.1 + i * 0.3}s`)} className="pva-grow absolute inset-0 rounded-sm bg-primary/60" />
              </span>
            ))}
          </div>
        </div>
        <div className={`p-2 ${CARD_CLASS}`}>
          <p className="flex items-center justify-between gap-1 font-mono text-micro text-muted-foreground">
            <span className="truncate">ATS score</span>
            <span style={at("3.1s")} className="pva-pop shrink-0 rounded bg-accent-soft px-1 text-accent-text">
              &lt;50ms
            </span>
          </p>
          <div className="mt-1.5 flex gap-1">
            {LUMA_KEYWORD_CLASSES.map((w, i) => (
              <span key={w} className="flex h-4 min-w-0 flex-1 items-center justify-center gap-0.5 rounded-sm border border-primary/30 bg-accent-soft/60">
                <span className={`h-1.5 rounded-sm bg-primary/45 ${w}`} />
                <Check style={at(`${2.3 + i * 0.25}s`)} className="pva-pop size-2.5 shrink-0 text-accent-text" />
              </span>
            ))}
          </div>
        </div>
      </div>

      <Caption
        steps={[
          ["a resume and a JD go in", at("0s", "1.4s")],
          ["bullets tailored to the JD", at("1.2s", "1.4s")],
          ["scored with no AI call", at("2.5s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

const LUMA_LOCKED = ["employer", "dates", "credentials"];
const LUMA_BULLETS = [
  { key: "kept-first", lineClass: "w-11/12", invented: false },
  { key: "invented", lineClass: "w-3/5", invented: true },
  { key: "kept-last", lineClass: "w-4/5", invented: false },
];

/** The AI rewrites the bullets; the server-side validator passes them one by one and reverts the one with an invented metric. */
function LumacvValidator() {
  return (
    <div className="relative flex h-full flex-col justify-center gap-2 px-4 pb-6 pt-6">
      <div className="flex flex-wrap gap-1">
        {LUMA_LOCKED.map((fact, i) => (
          <span key={fact} style={at(`${0.1 + i * 0.12}s`)} className={`pva-pop ${CHIP_CLASS} text-muted-foreground`}>
            <Lock className="size-2.5 shrink-0" />
            {fact}
          </span>
        ))}
      </div>

      <div className={`p-2 ${CARD_CLASS}`}>
        <p className={`flex items-center gap-1 ${LABEL_CLASS}`}>
          <ShieldCheck className="size-3 shrink-0 text-accent-text" />
          fact validator
        </p>
        <div className="relative mt-1.5 space-y-1">
          {LUMA_BULLETS.map((b, i) => (
            <div key={b.key} className="relative flex h-4 items-center gap-1.5">
              <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
              <span className="relative flex h-1.5 min-w-0 flex-1 items-center">
                {/* The original text, under the AI's rewrite. */}
                <span className={`h-full rounded-sm bg-muted-foreground/25 ${b.lineClass}`} />
                {b.invented ? (
                  <span style={at("0s", "2.7s")} className="pva-out absolute inset-0 flex items-center gap-1">
                    <span className={`relative h-full ${b.lineClass}`}>
                      <span style={at(`${0.3 + i * 0.2}s`)} className="pva-grow absolute inset-0 rounded-sm bg-primary/60" />
                    </span>
                    <span style={at("0.9s")} className="pva-pop shrink-0 rounded border border-warn/50 bg-warn-soft px-0.5 font-mono text-micro leading-none text-warn-text">
                      +metric
                    </span>
                  </span>
                ) : (
                  <span style={at(`${0.3 + i * 0.2}s`)} className={`pva-grow absolute inset-y-0 left-0 rounded-sm bg-primary/60 ${b.lineClass}`} />
                )}
              </span>
              <span className="flex w-[4.5rem] shrink-0 justify-end">
                {b.invented ? (
                  <span style={at("2.7s")} className="pva-pop flex items-center gap-0.5 rounded bg-muted px-1 font-mono text-micro text-muted-foreground">
                    <RotateCcw className="size-2.5 shrink-0" />
                    reverted
                  </span>
                ) : (
                  <Check style={at(`${1.35 + i * 0.4}s`)} className="pva-pop size-3 text-accent-text" />
                )}
              </span>
              {b.invented && (
                <span style={at("1.6s", "1.2s")} className="pva-blink pointer-events-none absolute -inset-x-1 -inset-y-0.5 rounded-md ring-2 ring-danger/60" />
              )}
            </div>
          ))}
          {/* The validator passes over the bullets, top to bottom. */}
          <span style={{ ...at("1.1s", "1.3s"), ...vars({ "--dy": "100%" }) }} className="pva-travel pointer-events-none absolute inset-0">
            <span className="absolute inset-x-0 top-0 h-px bg-primary" />
          </span>
        </div>
      </div>

      <Caption
        steps={[
          ["the AI tailors the bullets", at("0s", "1.4s")],
          ["an invented metric is caught", at("1.3s", "1.5s")],
          ["that bullet reverts to the original", at("2.7s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

const LUMA_TEMPLATES = [
  { key: "classic", picked: false },
  { key: "picked", picked: true },
  { key: "compact", picked: false },
  { key: "modern", picked: false },
  { key: "minimal", picked: false },
  { key: "column", picked: false },
];
const LUMA_PAGE_CLASSES = ["w-full", "w-4/5", "w-11/12", "w-3/5", "w-full", "w-2/3"];

/** A template is picked, the Typst CLI typesets it, and a vector PDF comes out. */
function LumacvTypst() {
  return (
    <div className="relative flex h-full items-center justify-center px-4 pb-6 pt-6">
      {/* Three rows: labels, the picture (templates > Typst > PDF), and the figures under it. */}
      <div className="grid grid-cols-[auto_auto_auto_auto_auto] items-center gap-x-1.5 gap-y-1 font-mono text-micro text-muted-foreground">
        <span>52 templates</span>
        <span />
        <span />
        <span />
        <span>vector PDF</span>

        <div className="grid w-fit grid-cols-3 gap-1">
          {LUMA_TEMPLATES.map((tpl, i) => (
            <span key={tpl.key} className="relative">
              <span style={at(`${i * 0.08}s`)} className="pva-pop block h-7 w-5 space-y-0.5 rounded-sm border border-border bg-card p-0.5">
                <span className="block h-1 w-3/4 rounded-[1px] bg-muted-foreground/45" />
                <span className="block h-0.5 w-full bg-muted-foreground/20" />
                <span className="block h-0.5 w-4/5 bg-muted-foreground/20" />
                <span className="block h-0.5 w-full bg-muted-foreground/20" />
              </span>
              {tpl.picked && <span style={at("0.7s")} className="pva-pop pointer-events-none absolute -inset-0.5 rounded ring-2 ring-primary" />}
            </span>
          ))}
        </div>
        <Arrow timing={at("1s", "0.5s")} />
        <span style={at("1.4s")} className="pva-press rounded-md border border-primary/40 bg-accent-soft px-1.5 py-1 font-semibold text-accent-text">
          Typst
        </span>
        <Arrow timing={at("1.8s", "0.5s")} />
        <div className="h-[4.5rem] w-14 space-y-1 rounded-sm border border-border bg-card p-1.5 shadow-e1">
          <span style={at("2.2s")} className="pva-slide block h-1.5 w-3/4 rounded-[1px] bg-foreground/60" />
          {LUMA_PAGE_CLASSES.map((w, i) => (
            <span key={`${w}-${i}`} style={at(`${2.3 + i * 0.1}s`)} className={`pva-slide block h-1 rounded-[1px] bg-muted-foreground/35 ${w}`} />
          ))}
        </div>

        <span />
        <span />
        <span style={at("1.7s")} className="pva-pop justify-self-center">
          20-45ms
        </span>
        <span />
        <span style={at("3s")} className="pva-pop">
          40-120KB
        </span>
      </div>

      <Caption
        steps={[
          ["pick one of 52 Typst templates", at("0s", "1.4s")],
          ["Typst typesets in 20-45ms", at("1.3s", "1.5s")],
          ["a vector PDF with ATS-parseable text", at("2.7s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

// ── claude-superpack ────────────────────────────────────────────────────────────────────────────

const SP_V4_SKILLS = Array.from({ length: 33 }, (_, i) => i);
const SP_V5_SKILLS = Array.from({ length: 9 }, (_, i) => i);
const SP_REFERENCES = [
  "frontend",
  "backend",
  "data",
  "ai-llm",
  "cloud",
  "devops",
  "sre",
  "security",
  "performance",
  "testing",
  "architecture",
  "quality",
  "docs",
  "parallel",
  "routing",
];
/** Two references a task happens to need (illustrative; any of them can be routed to). */
const SP_LOADED = ["security", "testing"];

/** Always-on context: 33 skills (2,753 tokens) shrink to 9 (742 tokens); the 15 references load only when needed. */
function SuperpackContext() {
  return (
    <div className="relative flex h-full flex-col justify-center gap-1.5 px-4 pb-6 pt-6">
      <p className={LABEL_CLASS}>always-on context</p>
      <div className="relative h-5 rounded-md border border-dashed border-border bg-card/60 p-0.5">
        <div style={{ ...at("0.5s", "1.5s"), ...vars({ "--s": 0.27 }) }} className="pva-shrink absolute inset-0.5 flex gap-px">
          {SP_V4_SKILLS.map((i) => (
            <span key={i} className="flex-1 rounded-[2px] bg-muted-foreground/35" />
          ))}
        </div>
        <div style={at("1.7s", "0.4s")} className="pva-fade relative flex h-full w-[27%] gap-px">
          {SP_V5_SKILLS.map((i) => (
            <span key={i} className="flex-1 rounded-[2px] bg-primary/70" />
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 font-mono text-micro">
        <span className="flex items-center gap-1.5">
          <span style={at("1.8s")} className="pva-fade text-accent-text">
            742 tokens
          </span>
          <span style={at("2.1s")} className="pva-pop rounded bg-accent-soft px-1 font-semibold text-accent-text">
            -73%
          </span>
        </span>
        <span className="relative text-muted-foreground">
          2,753 tokens
          <span style={at("1.9s", "0.4s")} className="pva-grow absolute inset-x-0 top-1/2 h-px bg-muted-foreground" />
        </span>
      </div>

      <p className={`mt-2 ${LABEL_CLASS}`}>15 domain references</p>
      <div className="flex gap-1">
        {SP_REFERENCES.map((ref) => (
          <span key={ref} className="relative h-4 min-w-0 flex-1 rounded-sm border border-border bg-card">
            {SP_LOADED.includes(ref) && (
              <span style={at(`${2.7 + SP_LOADED.indexOf(ref) * 0.35}s`)} className="pva-pop absolute -inset-px rounded-sm bg-primary/70" />
            )}
          </span>
        ))}
      </div>

      <Caption
        steps={[
          ["v4: 33 skills, always loaded", at("0s", "1.6s")],
          ["v5: 9 skills, 73% less context", at("1.5s", "1.4s")],
          ["loaded only when a task needs them", at("2.8s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

const SP_LEVELS = Array.from({ length: 4 }, (_, i) => i);
/** Rows from the top (highest risk) down to the lowest. */
const SP_RISK_ROW_CLASSES = ["bg-danger-soft", "bg-warn-soft", "bg-card", "bg-card"];

/** Two changes v4 treated alike land far apart on v5's two axes: the big safe refactor and the tiny risky IAM change. */
function SuperpackSizing() {
  return (
    <div className="relative flex h-full items-center gap-3 px-4 pb-6 pt-7">
      <div className="shrink-0">
        <p className={`mb-1 ${LABEL_TIGHT_CLASS}`}>risk</p>
        <div className="flex gap-1">
          <div className="flex w-4 flex-col justify-between py-0.5 font-mono text-micro text-muted-foreground">
            <span>R3</span>
            <span>R0</span>
          </div>
          <div className="relative grid grid-cols-4 gap-0.5">
            {SP_RISK_ROW_CLASSES.map((rowClass, r) =>
              SP_LEVELS.map((c) => <span key={`${r}-${c}`} className={`size-5 rounded-sm border border-border ${rowClass}`} />),
            )}
            {/* Where each change lands; both start together in the middle, as v4's single tier treated them. */}
            <span style={at("2s")} className="pva-pop pointer-events-none absolute left-0 top-0 size-5 rounded-sm ring-2 ring-danger/60" />
            <span style={at("2.2s")} className="pva-pop pointer-events-none absolute left-[4.125rem] top-[4.125rem] size-5 rounded-sm ring-2 ring-primary/60" />
            <span
              style={{ ...at("1.2s", "1s"), ...vars({ "--dx": "1.8125rem", "--dy": "1.8125rem" }) }}
              className="pva-move absolute left-1 top-1 size-3 rounded-full border-2 border-card bg-danger shadow-e1"
            />
            <span
              style={{ ...at("1.2s", "1s"), ...vars({ "--dx": "-1.8125rem", "--dy": "-1.8125rem" }) }}
              className="pva-move absolute left-[4.375rem] top-[4.375rem] size-3 rounded-full border-2 border-card bg-primary shadow-e1"
            />
          </div>
        </div>
        <div className="ml-5 mt-0.5 flex justify-between font-mono text-micro text-muted-foreground">
          <span>S0</span>
          <span>scope</span>
          <span>S3</span>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-2.5 font-mono text-micro">
        <div>
          <p className="flex items-center gap-1.5 text-foreground">
            <span className="size-2 shrink-0 rounded-full bg-danger" />
            <span className="truncate">one-line IAM change</span>
          </p>
          <p style={at("2.3s")} className="pva-pop ml-3.5 truncate text-muted-foreground">
            risk sets gate count
          </p>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-foreground">
            <span className="size-2 shrink-0 rounded-full bg-primary" />
            <span className="truncate">1,000-line refactor</span>
          </p>
          <p style={at("2.6s")} className="pva-pop ml-3.5 truncate text-muted-foreground">
            scope sets plan depth
          </p>
        </div>
      </div>

      <Caption
        steps={[
          ["v4: one tier for both changes", at("0s", "1.4s")],
          ["v5: sized on scope and risk", at("1.2s", "1.6s")],
          ["big is not the same as dangerous", at("2.7s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

const SP_LOG = [
  { key: "install", lineClass: "w-11/12", evidence: false },
  { key: "compile", lineClass: "w-3/5", evidence: false },
  { key: "warn", lineClass: "w-4/5", evidence: false },
  { key: "bundle", lineClass: "w-2/3", evidence: false },
  { key: "evidence", lineClass: "w-3/4", evidence: true },
  { key: "tail", lineClass: "w-1/2", evidence: false },
];

/** A "done" claim is blocked until there is evidence: gates.mjs digests the build output and the claim goes through. */
function SuperpackEvidence() {
  return (
    <div className="relative flex h-full flex-col justify-center px-4 pb-6 pt-7">
      <div className="flex items-center gap-1.5">
        <div className="min-w-0 flex-1">
          <p className={`truncate ${LABEL_TIGHT_CLASS}`}>15,247 bytes</p>
          <div className="mt-1 space-y-1 rounded-md bg-term p-1.5 shadow-e1">
            {SP_LOG.map((line, i) => (
              <span
                key={line.key}
                style={at(`${i * 0.08}s`)}
                className={`pva-slide block h-1 rounded-sm ${line.lineClass} ${line.evidence ? "bg-term-accent" : "bg-term-muted/60"}`}
              />
            ))}
          </div>
        </div>
        <div className="mt-4 flex shrink-0 flex-col items-center gap-0.5">
          <span className="font-mono text-micro text-foreground">gates.mjs</span>
          <span className="relative grid h-3 w-full place-items-center">
            <ChevronRight className="size-3.5 text-muted-foreground" />
            <Hop timing={at("1.1s", "0.6s")} />
          </span>
        </div>
        <div className="mt-4 w-[30%] shrink-0">
          <p className={`truncate ${LABEL_TIGHT_CLASS}`}>288 bytes</p>
          <div style={at("1.6s")} className="pva-pop mt-1 rounded-md bg-term p-1.5 shadow-e1">
            <span className="block h-1 w-3/4 rounded-sm bg-term-accent" />
          </div>
        </div>
      </div>

      {/* The evidence goes down from the digest to the gate's lock. */}
      <span className="relative mr-4 block h-3 w-px self-end bg-border">
        <Hop down timing={at("2.1s", "0.5s")} />
      </span>

      <div className="relative flex items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-1.5 shadow-e1">
        <span style={at("0.3s")} className="pva-pop shrink-0 rounded border border-border px-1 font-mono text-micro text-foreground">
          “done”
        </span>
        <span className="relative h-px min-w-0 flex-1 bg-border">
          <Hop timing={at("0.5s", "0.5s")} />
        </span>
        <span className="flex shrink-0 items-center gap-1 font-mono text-micro text-muted-foreground">
          <ShieldCheck className="size-3 shrink-0 text-accent-text" />
          evidence gate
        </span>
        <span className="relative grid size-4 shrink-0 place-items-center">
          <span style={at("0s", "2.8s")} className="pva-out absolute inset-0 grid place-items-center">
            <Lock className="size-3 text-danger" />
          </span>
          <Check style={at("2.7s")} className="pva-pop size-3.5 text-accent-text" />
        </span>
        <span style={at("0.8s", "1s")} className="pva-blink pointer-events-none absolute -inset-px rounded-lg ring-2 ring-danger/50" />
      </div>

      <Caption
        steps={[
          ["no evidence: “done” is blocked", at("0s", "1.3s")],
          ["gates.mjs digests the build output", at("1.2s", "1.5s")],
          ["with evidence, the claim goes through", at("2.6s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

// ── naukri-bot ──────────────────────────────────────────────────────────────────────────────────

const NK_DOTS = ["close", "minimize", "zoom"];

/** At a scheduled time the headless browser restores the saved session (no OTP) and uploads the resume. */
function NaukriUpload() {
  return (
    <div className="relative flex h-full items-center gap-1.5 px-4 pb-6 pt-7">
      <div className="flex w-[34%] shrink-0 flex-col items-start gap-1.5">
        <span style={at("0.1s")} className={`pva-pop ${CHIP_CLASS}`}>
          <Clock className="size-3 shrink-0 text-accent-text" />
          scheduled
        </span>
        <span style={at("0.3s")} className={`pva-pop ${CHIP_CLASS}`}>
          <Cookie className="size-3 shrink-0 text-accent-text" />
          b64 cookies
        </span>
      </div>

      <Arrow timing={at("1s", "0.5s")} />

      <div className="min-w-0 flex-1">
        <p className={`truncate ${LABEL_CLASS}`}>headless browser</p>
        <div style={at("0.5s")} className="pva-pop mt-1 overflow-hidden rounded-lg border border-border bg-card shadow-e1">
          <div className="flex items-center gap-1 border-b border-border bg-muted/60 px-1.5 py-1">
            {NK_DOTS.map((d) => (
              <span key={d} className="size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
            ))}
            <span className="ml-0.5 min-w-0 flex-1 truncate rounded-sm bg-card px-1 font-mono text-micro text-muted-foreground">naukri.com</span>
          </div>
          <div className="relative p-2">
            {/* The OTP wall that a fresh login hits; the restored session never sees it again. */}
            <div style={at("0s", "1.6s")} className="pva-out absolute inset-0 z-10 flex items-center justify-center gap-1.5 bg-card">
              <span className="font-mono text-micro text-warn-text">OTP</span>
              <span className="h-3 w-12 rounded-sm border border-warn/50 bg-warn-soft" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="size-4 shrink-0 rounded-full bg-muted-foreground/30" />
              <span className="min-w-0 flex-1 space-y-1">
                <span className="block h-1.5 w-3/4 rounded-sm bg-muted-foreground/30" />
                <span className="block h-1.5 w-1/2 rounded-sm bg-muted-foreground/20" />
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1">
              <FileText className="size-3.5 shrink-0 text-accent-text" />
              <span className="font-mono text-micro text-foreground">resume</span>
              <Clock className="size-2.5 shrink-0 text-muted-foreground" />
              <span className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-sm bg-muted">
                <span style={at("2s", "0.8s")} className="pva-grow absolute inset-0 rounded-sm bg-primary/70" />
              </span>
              <Check style={at("2.8s")} className="pva-pop size-3 shrink-0 text-accent-text" />
            </div>
          </div>
        </div>
      </div>

      <Caption
        steps={[
          ["scheduled time: the browser starts", at("0s", "1.2s")],
          ["session restored, OTP skipped", at("1.1s", "1.5s")],
          ["timestamped resume uploaded", at("2.6s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

const NK_PINGS = [
  { key: "first", hop: at("0.2s", "0.45s"), seen: at("0.65s") },
  { key: "second", hop: at("0.8s", "0.45s"), seen: at("1.25s") },
  { key: "third", hop: at("1.4s", "0.45s"), seen: at("1.85s") },
];
const NK_UPLOADS = [
  { key: "first", posClass: "left-[28%]", seen: at("2.5s") },
  { key: "second", posClass: "left-[72%]", seen: at("2.85s") },
];

/** cron-job.org pings the HTTP thread so the free instance never sleeps; the main poller uploads twice a day. */
function NaukriKeepalive() {
  return (
    <div className="relative flex h-full flex-col justify-center px-4 pb-6 pt-6">
      <div className="flex items-center gap-2">
        <span className={CHIP_CLASS}>
          <Timer className="size-3 shrink-0 text-accent-text" />
          cron-job.org
        </span>
        <span className="font-mono text-micro text-muted-foreground">every 5 min</span>
      </div>
      <span className="relative ml-6 block h-4 w-px bg-border">
        {NK_PINGS.map((p) => (
          <Hop key={p.key} down timing={p.hop} />
        ))}
      </span>

      <div className={`p-2 ${CARD_CLASS}`}>
        <div className="flex items-center gap-1.5 font-mono text-micro">
          <span className="truncate text-muted-foreground">Render free tier</span>
          <span className="flex shrink-0 items-center gap-1 text-muted-foreground">
            <Container className="size-3 shrink-0" />
            Docker
          </span>
          <span className="relative ml-auto flex shrink-0 items-center gap-1 rounded bg-accent-soft px-1 text-accent-text">
            <span className="size-1.5 rounded-full bg-primary" />
            awake
            <span style={at("1.9s", "1s")} className="pva-ring pointer-events-none absolute -inset-0.5 rounded ring-2 ring-primary/50" />
          </span>
        </div>
        <div className="mt-2 space-y-2 font-mono text-micro">
          <div className="flex h-3 items-center gap-2">
            <span className="w-[5.25rem] shrink-0 text-foreground">HTTP daemon</span>
            <span className="flex items-center gap-1">
              {NK_PINGS.map((p) => (
                <span key={p.key} style={p.seen} className="pva-pop size-1.5 rounded-full bg-primary" />
              ))}
            </span>
          </div>
          <div className="flex h-3 items-center gap-2">
            <span className="w-[5.25rem] shrink-0 text-foreground">main poller</span>
            <span className="relative h-1 min-w-0 flex-1 rounded-full bg-muted">
              {NK_UPLOADS.map((u) => (
                <span key={u.key} className={`absolute top-1/2 -ml-2 -mt-2 ${u.posClass}`}>
                  <span style={u.seen} className="pva-pop grid size-4 place-items-center rounded-full bg-primary">
                    <Upload className="size-2.5 text-primary-foreground" />
                  </span>
                </span>
              ))}
            </span>
            <span className="shrink-0 text-muted-foreground">2x daily</span>
          </div>
        </div>
      </div>

      <Caption
        steps={[
          ["cron-job.org pings every 5 min", at("0s", "1.9s")],
          ["so the free instance never sleeps", at("1.8s", "1.1s")],
          ["the poller uploads twice a day", at("2.8s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

// ── zabesync ────────────────────────────────────────────────────────────────────────────────────

/** One stop of the pipeline: a logo (or an icon) in a tile, its name under it. */
function ZbNode({ children, label, tile }: { children: ReactNode; label: string; tile?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="relative grid size-9 place-items-center rounded-lg border border-border bg-card shadow-e1">
        {children}
        {tile}
      </span>
      <span className="whitespace-nowrap font-mono text-micro text-muted-foreground">{label}</span>
    </div>
  );
}

/** A horizontal link between two nodes, level with the middle of the tiles. */
function ZbLink({ timing }: { timing: CSSProperties }) {
  return (
    <span className="relative mx-1 mt-[1.125rem] h-px self-start bg-border">
      <Hop timing={timing} />
    </span>
  );
}

/** Discord triggers n8n on EC2; Supabase dedups; the LLM drafts, images go to Drive; LinkedIn publishes. */
function ZabesyncPipeline() {
  return (
    <div className="relative flex h-full flex-col items-center justify-center px-4 pb-6 pt-6">
      <div className="grid w-full max-w-[22rem] grid-cols-[auto_minmax(0.75rem,1fr)_auto_minmax(0.75rem,1fr)_auto_minmax(0.75rem,1fr)_auto]">
        <span style={at("0.1s")} className="pva-press block">
          <ZbNode label="Discord">
            <Logo tool="Discord Bots" className="size-5" />
          </ZbNode>
        </span>
        <ZbLink timing={at("0.3s", "0.5s")} />
        <ZbNode label="n8n · EC2" tile={<span style={at("0.7s")} className="pva-ring pointer-events-none absolute -inset-1 rounded-xl ring-2 ring-primary/50" />}>
          <Logo tool="n8n" className="size-5" />
        </ZbNode>
        <ZbLink timing={at("1.5s", "0.5s")} />
        <ZbNode label="LLM" tile={<span style={at("1.9s")} className="pva-ring pointer-events-none absolute -inset-1 rounded-xl ring-2 ring-primary/50" />}>
          <Sparkles className="size-4 text-accent-text" />
        </ZbNode>
        <ZbLink timing={at("2.6s", "0.5s")} />
        <ZbNode label="LinkedIn" tile={<DoneBadge timing={at("3.1s")} />}>
          <Logo tool="LinkedIn API" className="size-5" />
        </ZbNode>

        {/* Under n8n: Supabase (dedup state). Under the LLM: Drive (the generated images). */}
        <span className="relative col-start-3 mx-auto my-0.5 h-3 w-px bg-border">
          <Hop down timing={at("0.9s", "0.4s")} />
        </span>
        <span className="relative col-start-5 mx-auto my-0.5 h-3 w-px bg-border">
          <Hop down timing={at("2.1s", "0.4s")} />
        </span>
        <span className="col-start-3">
          <ZbNode label="Supabase" tile={<DoneBadge timing={at("1.3s")} />}>
            <Logo tool="Supabase" className="size-5" />
          </ZbNode>
        </span>
        <span className="col-start-5">
          <ZbNode label="Drive" tile={<DoneBadge timing={at("2.5s")} />}>
            <ImageIcon className="size-4 text-muted-foreground" />
          </ZbNode>
        </span>
      </div>

      <Caption
        steps={[
          ["Discord triggers n8n on EC2", at("0s", "1.2s")],
          ["deduped in Supabase, drafted by the LLM", at("1.1s", "1.7s")],
          ["published to LinkedIn", at("2.8s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

const ZB_IDEAS = [
  { key: "first", lineClass: "w-4/5", picked: false },
  { key: "picked", lineClass: "w-3/5", picked: true },
  { key: "last", lineClass: "w-2/3", picked: false },
];

/** Discord is the control plane: ideas are pitched, one is picked, a post and image are drafted, approve publishes it. */
function ZabesyncDiscord() {
  return (
    <div className="relative flex h-full items-center gap-1 px-4 pb-6 pt-6">
      <div className="flex w-[45%] shrink-0 flex-col items-start gap-1.5">
        <span style={at("0.2s")} className="pva-press rounded-md bg-primary px-1.5 py-0.5 font-mono text-micro font-semibold text-primary-foreground">
          /generate-ideas
        </span>
        <div className={`w-full p-2 ${CARD_CLASS}`}>
          <p className={`flex items-center gap-1 ${LABEL_CLASS}`}>
            <Logo tool="Discord Bots" className="size-3" />
            ideas
          </p>
          <div className="mt-1.5 space-y-1">
            {ZB_IDEAS.map((idea, i) => (
              <div key={idea.key} className="relative flex h-2.5 items-center">
                <span style={at(`${0.5 + i * 0.15}s`)} className="pva-slide flex min-w-0 flex-1 items-center gap-1">
                  <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
                  <span className={`h-1.5 rounded-sm bg-muted-foreground/30 ${idea.lineClass}`} />
                </span>
                {idea.picked && <span style={at("1.1s")} className="pva-pop pointer-events-none absolute -inset-x-1 -inset-y-0.5 rounded ring-1 ring-primary" />}
              </div>
            ))}
          </div>
          <span className="mt-1.5 flex items-center justify-between gap-1 rounded-sm border border-border px-1 font-mono text-micro text-muted-foreground">
            <span className="truncate">select ideas</span>
            <ChevronDown className="size-3 shrink-0" />
          </span>
        </div>
      </div>

      <Arrow timing={at("1.3s", "0.5s")} />

      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <div style={at("1.7s")} className={`pva-pop w-full p-2 ${CARD_CLASS}`}>
          <p className={LABEL_CLASS}>draft</p>
          <span style={at("1.9s")} className="pva-pop mt-1.5 grid h-7 place-items-center rounded-sm bg-muted">
            <ImageIcon className="size-3.5 text-muted-foreground" />
          </span>
          <span className="mt-1 block space-y-1">
            <span style={at("2.1s")} className="pva-grow block h-1.5 w-full rounded-sm bg-muted-foreground/30" />
            <span style={at("2.25s")} className="pva-grow block h-1.5 w-3/4 rounded-sm bg-muted-foreground/30" />
          </span>
          <span className="mt-1.5 flex gap-1">
            <span style={at("2.6s")} className="pva-press rounded bg-primary px-1 font-mono text-micro text-primary-foreground">
              approve
            </span>
            <span className="rounded border border-border px-1 font-mono text-micro text-muted-foreground">reject</span>
          </span>
        </div>
        <span style={at("3s")} className="pva-pop flex items-center gap-1 rounded-md border border-primary/40 bg-accent-soft px-1.5 py-0.5 font-mono text-micro text-accent-text">
          <Logo tool="LinkedIn API" className="size-3" />
          posted
          <Check className="size-3 shrink-0" />
        </span>
      </div>

      <Caption
        steps={[
          ["/generate-ideas: ideas pitched", at("0s", "1.3s")],
          ["one picked: post and image drafted", at("1.2s", "1.5s")],
          ["approved, posted to LinkedIn", at("2.7s")],
        ]}
      />
      <Illustration />
    </div>
  );
}

// ── registry ────────────────────────────────────────────────────────────────────────────────────

export const AUTOMATION_VISUALS: Record<string, () => JSX.Element> = {
  "lumacv-tailor": LumacvTailor,
  "lumacv-validator": LumacvValidator,
  "lumacv-typst": LumacvTypst,
  "claude-superpack-context": SuperpackContext,
  "claude-superpack-sizing": SuperpackSizing,
  "claude-superpack-evidence": SuperpackEvidence,
  "naukri-bot-upload": NaukriUpload,
  "naukri-bot-keepalive": NaukriKeepalive,
  "zabesync-pipeline": ZabesyncPipeline,
  "zabesync-discord": ZabesyncDiscord,
};
