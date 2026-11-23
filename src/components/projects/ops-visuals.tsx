import "./ops-visuals.css";
import Image from "@/components/ui/image";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Check,
  ChevronRight,
  CloudOff,
  Database,
  Dumbbell,
  HardDrive,
  KeyRound,
  Mail,
  MessageSquare,
  Plus,
  Server,
  UserX,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { Illustration, vars } from "@/components/projects/visual-kit";
import { getToolIcon } from "@/lib/tool-icons";

/**
 * "What I built" pictures for three projects: the observability platform, the Auth0 tenant migration
 * and FitPal (a Web Apps project, kept here; the other Web Apps pictures are in web-visuals.tsx).
 * Each plays one short story (a few seconds, once) that shows how the thing works, and rests on its
 * finished picture. They follow jsm-visuals.tsx: labelled as illustrations, decorative
 * (`aria-hidden` on the PlayCard panel), theme tokens only, and motion from CSS (`.pvc-*` in
 * ops-visuals.css, plus the shared `.ph-pop` and `.ph-cap-*`), transform and opacity only.
 *
 * Every word and number on a picture comes from that project's entry in `src/data/projects.json`;
 * anything else is a generic placeholder (grey lines, dots, blank rows). The source is split into one
 * section per project (the `// ── <slug> ──` markers) so src/lib/ops-visuals.test.ts can check that.
 * Timings, sizes and offsets live in `className` and `style` (styling, not facts).
 */

// ── shared ──────────────────────────────────────────────────────────────────────────────────────

/** A tool's own logo (a local SVG). Decorative: its name is always written next to it. */
function Logo({ tool, className = "" }: { tool: string; className?: string }) {
  const icon = getToolIcon(tool);
  if (!icon) return null;
  return <Image src={icon.url} alt="" width={14} height={14} className={`size-3.5 shrink-0 ${className}`} />;
}

/**
 * A wire between two boxes. Each delay in `run` sends a dot along it left to right, `back` right to
 * left, `shuttle` there and back. The moving element is a full-width wrapper, so the trip is the
 * wire's own length whatever the card's width.
 */
function Wire({
  run = [],
  back = [],
  shuttle = [],
  t,
  className = "",
}: {
  run?: string[];
  back?: string[];
  shuttle?: string[];
  t?: string;
  className?: string;
}) {
  const dots = [
    ...run.map((d) => ({ d, cls: "pvc-run" })),
    ...back.map((d) => ({ d, cls: "pvc-back" })),
    ...shuttle.map((d) => ({ d, cls: "pvc-shuttle" })),
  ];
  return (
    <span className={`relative block h-px bg-border ${className}`}>
      {dots.map(({ d, cls }) => (
        <span key={cls + d} style={vars(t ? { "--d": d, "--t": t } : { "--d": d })} className={`${cls} absolute inset-0`}>
          <span className="absolute -top-[2.5px] left-0 size-1.5 rounded-full bg-primary" />
        </span>
      ))}
    </span>
  );
}

/** A vertical wire: each delay drops a dot from top to bottom. */
function Drop({ delays, className = "" }: { delays: string[]; className?: string }) {
  return (
    <span className={`relative block w-px bg-border ${className}`}>
      {delays.map((d) => (
        <span key={d} style={vars({ "--d": d })} className="pvc-drop absolute inset-0">
          <span className="absolute -left-[2.5px] top-0 size-1.5 rounded-full bg-primary" />
        </span>
      ))}
    </span>
  );
}

/** A ring that flashes around a box when something lands in it. */
function Flash({ d }: { d: string }) {
  return (
    <span style={vars({ "--d": d })} className="pvc-hl pointer-events-none absolute -inset-0.5 rounded-[0.6rem] ring-2 ring-primary/50" />
  );
}

/** The one-line caption at the bottom: its lines (`ph-cap-*` spans) show in turn, the last one stays. */
function Caption({ children }: { children: ReactNode }) {
  return (
    <p className="absolute inset-x-3 bottom-2 h-3.5 whitespace-nowrap text-center font-mono text-micro text-muted-foreground">
      {children}
    </p>
  );
}

// Panels are 246px to 575px wide: two cards per row from `sm` (640px) leaves the narrowest panels
// between `sm` and `md`, so the `sm:max-md:` classes below tighten gaps there and drop decorative
// icons; nothing is cut short at any width.

/** A micro label above a box, like "request" and "queue" in the service desk picture. */
function Label({ children }: { children: ReactNode }) {
  return <p className="truncate font-mono text-micro tracking-widest text-muted-foreground">{children}</p>;
}

// ── observability-platform ──────────────────────────────────────────────────────────────────────

const SERVICES = [
  { key: "a", scrapes: ["0.2s", "0.9s"] },
  { key: "b", scrapes: ["0.35s", "1.05s"] },
  { key: "c", scrapes: ["0.5s", "1.2s"] },
];

// The four golden signals, as Grafana shows them per service. The bar heights are placeholders.
const SIGNALS = [
  { name: "latency", bars: [45, 60, 50, 70, 55, 65, 60] },
  { name: "traffic", bars: [40, 55, 70, 60, 80, 70, 90] },
  { name: "errors", bars: [15, 10, 20, 10, 15, 10, 12] },
  { name: "saturation", bars: [50, 55, 50, 60, 65, 60, 70] },
];

/** Prometheus scrapes the services and keeps the series (TSDB); Grafana shows the golden signals. */
function ObsScrape() {
  return (
    <div className="relative flex h-full items-center px-4 pb-6 pt-5">
      <div className="flex w-full items-end gap-2">
        <div className="w-[6.5rem] shrink-0">
          <Label>services</Label>
          <div className="mt-1.5 flex justify-between px-1">
            {SERVICES.map((s) => (
              <div key={s.key} className="flex flex-col items-center">
                <span className="grid size-6 place-items-center rounded-md border border-border bg-card shadow-e1">
                  <Server className="size-3 text-muted-foreground" />
                </span>
                {/* Scraped: a dot drops from the service into Prometheus, twice. */}
                <Drop delays={s.scrapes} className="h-3" />
              </div>
            ))}
          </div>
          <div className="relative rounded-lg border border-primary/40 bg-accent-soft px-1.5 py-1.5">
            <Flash d="1.6s" />
            <p className="flex items-center gap-1 font-mono text-micro text-foreground">
              <Logo tool="Prometheus" />
              Prometheus
            </p>
            <p className="mt-1 flex items-center gap-1 font-mono text-micro text-muted-foreground">
              <Database className="size-3 shrink-0" />
              TSDB
            </p>
          </div>
        </div>

        <Wire run={["1.8s"]} className="mb-[1.45rem] w-4 shrink-0" />

        <div style={vars({ "--d": "2.3s" })} className="min-w-0 flex-1 rounded-lg border border-border bg-card p-2 shadow-e1">
          <p className="flex items-center gap-1 font-mono text-micro text-foreground">
            <Logo tool="Grafana" />
            Grafana
          </p>
          <div className="mt-1.5 space-y-1">
            {SIGNALS.map((s, r) => (
              <div key={s.name} className="flex items-center gap-1.5">
                <span className="w-[4.25rem] shrink-0 font-mono text-micro text-muted-foreground">{s.name}</span>
                <span className="flex h-3 min-w-0 flex-1 items-end gap-px">
                  {s.bars.map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}%`, ...vars({ "--i": r * s.bars.length + i }) }}
                      className="pvc-bar min-w-0 flex-1 rounded-t-[1px] bg-primary/60"
                    />
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Caption>
        <span style={vars({ "--t": "2.4s" })} className="ph-cap-out absolute inset-0">
          Prometheus scrapes each service…
        </span>
        <span style={vars({ "--t": "0.6s", "--d": "2.3s" })} className="ph-cap-in absolute inset-0">
          …unified SLIs in Grafana
        </span>
      </Caption>
      <Illustration />
    </div>
  );
}

const ROUTES = [
  { severity: "standard", channel: "Teams/Slack", Icon: MessageSquare, alertAt: "0.3s", sendAt: "0.8s", landAt: "1.45s" },
  { severity: "critical", channel: "Email", Icon: Mail, alertAt: "2s", sendAt: "2.5s", landAt: "3.15s" },
];

/** Alertmanager routes by severity: a standard alert goes to Teams/Slack, a critical one to Email. */
function ObsAlerts() {
  return (
    <div className="relative flex h-full items-center px-4 pb-6 pt-5">
      <div className="flex w-full items-center">
        <div className="w-[7rem] shrink-0 rounded-lg border border-border bg-card px-1.5 py-2 shadow-e1">
          <p className="flex items-center gap-1 font-mono text-micro text-foreground">
            <Bell className="size-3 shrink-0 text-accent-text" />
            Alertmanager
          </p>
          <div className="mt-2 space-y-1">
            {ROUTES.map((r) => (
              <span
                key={r.severity}
                style={vars({ "--d": r.alertAt })}
                className="ph-pop flex items-center gap-1 rounded-md border border-border bg-secondary px-1 py-0.5 font-mono text-micro text-foreground"
              >
                <span className={`size-1.5 shrink-0 rounded-full ${r.severity === "critical" ? "bg-danger" : "bg-warn"}`} />
                {r.severity}
              </span>
            ))}
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          {ROUTES.map((r) => (
            <div key={r.channel} className="flex items-center">
              <Wire run={[r.sendAt]} className="w-5 shrink-0" />
              <div className="relative min-w-0 flex-1 rounded-lg border border-border bg-card px-1.5 py-1 shadow-e1">
                <Flash d={r.landAt} />
                <p className="flex items-center gap-1 truncate font-mono text-micro text-foreground">
                  <r.Icon className="size-3 shrink-0 text-muted-foreground" />
                  {r.channel}
                </p>
                <span style={vars({ "--d": r.landAt })} className="pvc-in mt-1 flex items-center gap-1">
                  <span
                    className={`rounded border px-1 font-mono text-micro ${
                      r.severity === "critical" ? "border-danger/40 bg-danger-soft text-danger-text" : "border-warn/40 bg-warn-soft text-warn-text"
                    }`}
                  >
                    {r.severity}
                  </span>
                  <span className="h-1.5 min-w-0 flex-1 rounded-sm bg-muted" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Caption>
        <span style={vars({ "--t": "2.1s" })} className="ph-cap-out absolute inset-0">
          standard → Teams/Slack
        </span>
        <span style={vars({ "--t": "2.1s", "--d": "1.9s" })} className="ph-cap-blink absolute inset-0">
          critical → Email
        </span>
        <span style={vars({ "--t": "0.6s", "--d": "3.9s" })} className="ph-cap-in absolute inset-0">
          routed by severity
        </span>
      </Caption>
      <Illustration />
    </div>
  );
}

/** A bell at the end of a detection bar: the moment the incident is detected. */
function Detected({ d, fresh }: { d: string; fresh?: boolean }) {
  return (
    <span
      style={vars({ "--d": d })}
      className={`ph-pop absolute -right-2.5 -top-1.5 grid size-5 place-items-center rounded-full border shadow-e1 ${
        fresh ? "border-primary/50 bg-accent-soft text-accent-text" : "border-border bg-card text-muted-foreground"
      }`}
    >
      <Bell className="size-3" />
    </span>
  );
}

/**
 * Detection time, before and after: both bars start at the incident and grow at the same speed; the
 * new one is detected at 40% of the old time (60% lower MTTD), and the gap is the time saved.
 */
function ObsMttd() {
  return (
    <div className="relative flex h-full flex-col justify-center px-4 pb-6 pt-5">
      <Label>detection time</Label>
      <div className="mt-3 space-y-3 pr-3">
        <div className="flex items-center gap-2">
          <span className="w-[2.75rem] shrink-0 font-mono text-micro text-muted-foreground">before</span>
          <div className="relative h-2 flex-1 rounded-full bg-muted">
            <span style={vars({ "--t": "3s", "--d": "0.3s" })} className="pvc-fill absolute inset-0 rounded-full bg-muted-foreground/40" />
            <Detected d="3.3s" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-[2.75rem] shrink-0 font-mono text-micro text-muted-foreground">after</span>
          <div className="relative h-2 flex-1 rounded-full bg-muted">
            <span className="absolute inset-y-0 left-0 w-[40%]">
              <span style={vars({ "--t": "1.2s", "--d": "0.3s" })} className="pvc-fill absolute inset-0 rounded-full bg-primary/70" />
              <Detected d="1.5s" fresh />
            </span>
            {/* The time saved: from where "after" is detected to where "before" was. */}
            <span
              style={vars({ "--d": "3.4s" })}
              className="pvc-fade absolute left-[40%] right-0 top-full mt-1.5 h-1.5 rounded-b-sm border-x border-b border-dashed border-primary/60"
            />
            <span className="absolute left-[40%] right-0 top-full mt-3.5 flex justify-center">
              <span
                style={vars({ "--d": "3.5s" })}
                className="ph-pop whitespace-nowrap rounded-md border border-primary/40 bg-accent-soft px-1.5 font-mono text-micro text-accent-text"
              >
                60% lower MTTD
              </span>
            </span>
          </div>
        </div>
      </div>
      <div className="h-7" />

      <Caption>
        <span style={vars({ "--t": "3.3s" })} className="ph-cap-out absolute inset-0">
          before: hours to find signal
        </span>
        <span style={vars({ "--t": "0.6s", "--d": "3.2s" })} className="ph-cap-in absolute inset-0">
          after: SLI-focused views
        </span>
      </Caption>
      <Illustration />
    </div>
  );
}

// ── auth0-migration ─────────────────────────────────────────────────────────────────────────────

/** One user in a tenant: an avatar, a line for the profile, and the password hash (the key). */
function UserRow({ fresh }: { fresh?: boolean }) {
  return (
    <span
      className={`flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 ${fresh ? "border-primary/40 bg-accent-soft" : "border-border bg-card"}`}
    >
      <span className={`size-2 shrink-0 rounded-full ${fresh ? "bg-primary" : "bg-muted-foreground/40"}`} />
      <span className={`h-1.5 min-w-0 flex-1 rounded-sm ${fresh ? "bg-primary/40" : "bg-muted"}`} />
      <KeyRound className={`size-3 shrink-0 ${fresh ? "text-accent-text" : "text-muted-foreground"}`} />
    </span>
  );
}

/** An Auth0 tenant: a label above, the tenant's name, its users. */
function Tenant({ tag, name, fresh, children }: { tag: string; name: string; fresh?: boolean; children: ReactNode }) {
  return (
    <div className="min-w-0 flex-1">
      <Label>{tag}</Label>
      <div className={`mt-1.5 rounded-lg border bg-card p-1.5 shadow-e1 ${fresh ? "border-primary/40" : "border-border"}`}>
        <p className="mb-1.5 truncate font-mono text-micro text-foreground">
          <span className="text-muted-foreground">Auth0 · </span>
          {name}
        </p>
        <div className="space-y-1">{children}</div>
      </div>
    </div>
  );
}

// Each user leaves the legacy tenant, crosses, and lands in the new one with the same key.
const MOVES = [
  { key: "a", out: "0.4s", go: "0.45s", land: "1s" },
  { key: "b", out: "1.1s", go: "1.15s", land: "1.7s" },
  { key: "c", out: "1.8s", go: "1.85s", land: "2.4s" },
];
// The sign-in strip: one tick per moment, all green, no gap (placeholder count).
const SIGN_INS = Array.from({ length: 22 }, (_, i) => i);

/** Users move from the legacy tenant (Lynks) to the new one (Rivafy) with their password hashes. */
function Auth0Cutover() {
  return (
    <div className="relative flex h-full flex-col justify-center px-4 pb-6 pt-5">
      <div className="flex items-center">
        <Tenant tag="legacy" name="Lynks">
          {MOVES.map((m) => (
            <span key={m.key} style={vars({ "--d": m.out })} className="pvc-ghost block">
              <UserRow />
            </span>
          ))}
        </Tenant>
        <Wire run={MOVES.map((m) => m.go)} t="0.6s" className="mt-5 w-6 shrink-0" />
        <Tenant tag="new" name="Rivafy" fresh>
          {MOVES.map((m) => (
            <span key={m.key} style={vars({ "--d": m.land })} className="pvc-in block">
              <UserRow fresh />
            </span>
          ))}
        </Tenant>
      </div>

      {/* Sign-ins keep working the whole time: the strip fills with no gap. */}
      <div className="mt-3 flex items-center gap-2">
        <span className="shrink-0 font-mono text-micro text-muted-foreground">sign-ins</span>
        <span className="flex h-2.5 min-w-0 flex-1 items-end justify-between">
          {SIGN_INS.map((i) => (
            <span key={i} style={vars({ "--i": i })} className="pvc-tick h-full w-[3px] rounded-sm bg-primary/70" />
          ))}
        </span>
      </div>

      <Caption>
        <span style={vars({ "--t": "1.9s" })} className="ph-cap-out absolute inset-0">
          users move with password hashes…
        </span>
        <span style={vars({ "--t": "1.9s", "--d": "1.7s" })} className="ph-cap-blink absolute inset-0">
          no password reset prompt
        </span>
        <span style={vars({ "--t": "0.6s", "--d": "3.4s" })} className="ph-cap-in absolute inset-0">
          1,000+ users, zero downtime
        </span>
      </Caption>
      <Illustration />
    </div>
  );
}

const COGNITO_USERS = [
  { key: "a", out: "2.2s", back: "2.25s", land: "2.8s" },
  { key: "b", out: "2.45s", back: "2.5s", land: "3.05s" },
];

/**
 * Auth0 was fetching legacy users through a hidden AWS Cognito layer (each round trip adding cost);
 * the users move straight into Auth0, the layer goes, and $15k/year with it.
 */
function Auth0Cognito() {
  return (
    <div className="relative flex h-full flex-col justify-center px-4 pb-6 pt-5">
      <div className="flex items-center">
        <div className="min-w-0 flex-1 rounded-lg border border-primary/40 bg-card p-1.5 shadow-e1">
          <p className="mb-1.5 font-mono text-micro text-foreground">Auth0</p>
          <div className="space-y-1">
            <UserRow fresh />
            {COGNITO_USERS.map((u) => (
              <span key={u.key} style={vars({ "--d": u.land })} className="pvc-in-r block">
                <UserRow fresh />
              </span>
            ))}
          </div>
        </div>

        <span style={vars({ "--d": "3.2s" })} className="pvc-dim block w-7 shrink-0">
          <Wire shuttle={["0.2s", "1s"]} back={COGNITO_USERS.map((u) => u.back)} />
        </span>

        <div style={vars({ "--d": "3.2s" })} className="pvc-dim relative min-w-0 flex-1 rounded-lg border border-dashed border-input bg-card p-1.5">
          <span className="absolute -top-2 left-1.5 rounded border border-warn/40 bg-warn-soft px-1 font-mono text-micro text-warn-text">hidden</span>
          {/* Each proxied request costs: a coin shows up, and goes when the layer does. */}
          {["0.7s", "1.5s"].map((d, i) => (
            <span
              key={d}
              style={{ right: `${0.375 + i * 1.1}rem`, ...vars({ "--d": d, "--t": i ? "1.6s" : "2.4s" }) }}
              className="pvc-blink absolute -top-2 grid size-4 place-items-center rounded-full border border-warn/40 bg-warn-soft font-mono text-micro text-warn-text"
            >
              $
            </span>
          ))}
          <p className="mb-1.5 mt-1 truncate font-mono text-micro text-foreground">AWS Cognito</p>
          <div className="space-y-1">
            {COGNITO_USERS.map((u) => (
              <span key={u.key} style={vars({ "--d": u.out })} className="pvc-ghost block">
                <UserRow />
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 flex justify-center">
        <span
          style={vars({ "--d": "3.6s" })}
          className="ph-pop rounded-md border border-primary/40 bg-accent-soft px-2 py-0.5 font-mono text-micro text-accent-text"
        >
          $15k/year saved
        </span>
      </div>

      <Caption>
        <span style={vars({ "--t": "2.3s" })} className="ph-cap-out absolute inset-0">
          a hidden Cognito layer adds cost…
        </span>
        <span style={vars({ "--t": "0.6s", "--d": "2.2s" })} className="ph-cap-in absolute inset-0">
          …users moved directly into Auth0
        </span>
      </Caption>
      <Illustration />
    </div>
  );
}

// ── fitpal ──────────────────────────────────────────────────────────────────────────────────────

// Two weeks of the analytics heatmap (placeholder levels); the last square is today.
const HEAT = [0.2, 0.6, 0, 0.9, 0.4, 0, 0.7, 0.5, 0, 0.8, 0.3, 0.6, 0];

/** The installed app's frame: a phone-shaped card. */
function Phone({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`relative shrink-0 rounded-[0.875rem] border-2 border-border bg-card p-2 shadow-e1 ${className}`}>{children}</div>;
}

/** A workout is logged in the app, saved to the browser's localStorage, and shows on today's square. */
function FitLocal() {
  return (
    <div className="relative flex h-full items-center justify-center gap-2 px-4 pb-6 pt-5">
      <Phone className="w-[6.5rem]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 font-mono text-micro text-foreground">
            <Dumbbell className="size-3 text-accent-text" />
            FitPal
          </span>
          <span style={vars({ "--d": "0.5s" })} className="pvc-press grid size-4 place-items-center rounded-full bg-primary text-primary-foreground">
            <Plus className="size-2.5" />
          </span>
        </div>
        <span className="mt-1 inline-block rounded bg-accent-soft px-1 font-mono text-micro text-accent-text">6-day PPL</span>
        <div className="mt-1.5 space-y-1">
          {["a", "b"].map((k) => (
            <span key={k} className="flex gap-1">
              <span className="h-1.5 w-3/5 rounded-sm bg-muted" />
              <span className="h-1.5 w-1/4 rounded-sm bg-muted" />
            </span>
          ))}
          <span style={vars({ "--d": "0.8s" })} className="pvc-in flex gap-1">
            <span className="h-1.5 w-3/5 rounded-sm bg-primary/60" />
            <span className="h-1.5 w-1/4 rounded-sm bg-primary/40" />
          </span>
        </div>
        <div className="mt-2 grid w-fit grid-cols-7 gap-0.5">
          {HEAT.map((v, i) => (
            <span key={i} className="size-2 rounded-[2px] bg-muted">
              <span style={{ opacity: v }} className="block size-full rounded-[2px] bg-primary" />
            </span>
          ))}
          <span className="relative size-2 rounded-[2px] bg-muted">
            <span style={vars({ "--d": "2.5s" })} className="ph-pop absolute inset-0 rounded-[2px] bg-primary ring-1 ring-primary/60" />
          </span>
        </div>
      </Phone>

      <Wire run={["1.1s"]} className="w-6 shrink-0" />

      <div className="w-[7.25rem] min-w-0 shrink">
        <div className="relative rounded-lg border border-primary/40 bg-accent-soft p-1.5">
          <Flash d="1.7s" />
          <p className="flex items-center gap-1 truncate font-mono text-micro text-foreground">
            <HardDrive className="size-3 shrink-0 text-accent-text" />
            localStorage
          </p>
          <div className="mt-1.5 space-y-1">
            <span className="block h-1.5 w-4/5 rounded-sm bg-primary/25" />
            <span className="block h-1.5 w-2/3 rounded-sm bg-primary/25" />
            <span style={vars({ "--d": "1.7s" })} className="pvc-in block h-1.5 w-3/5 rounded-sm bg-primary/60" />
          </div>
        </div>
        <p className="mt-2 flex items-center gap-1 font-mono text-micro text-muted-foreground">
          <CloudOff className="size-3 shrink-0" />
          no cloud
        </p>
        <p className="mt-1 flex items-center gap-1 font-mono text-micro text-muted-foreground">
          <UserX className="size-3 shrink-0" />
          no account
        </p>
      </div>

      <Caption>
        <span style={vars({ "--t": "1.8s" })} className="ph-cap-out absolute inset-0">
          a workout is logged…
        </span>
        <span style={vars({ "--t": "0.6s", "--d": "1.7s" })} className="ph-cap-in absolute inset-0">
          …kept in the browser only
        </span>
      </Caption>
      <Illustration />
    </div>
  );
}

/**
 * Where the service worker answers a request from: `lit` is when this source serves it (`blink`: only
 * for a while), `fail` when it stops answering.
 */
function Source({ Icon, lit, blink, fail }: { Icon: LucideIcon; lit: string; blink?: string; fail?: string }) {
  return (
    <span className="relative grid size-5 shrink-0 place-items-center rounded-md border border-border bg-card">
      <Icon className="size-3 text-muted-foreground" />
      <span
        style={vars(blink ? { "--d": lit, "--t": blink } : { "--d": lit })}
        className={`${blink ? "pvc-blink" : "ph-pop"} absolute -inset-px grid place-items-center rounded-md border border-primary/60 bg-accent-soft`}
      >
        <Icon className="size-3 text-accent-text" />
      </span>
      {fail && (
        <span style={vars({ "--d": fail })} className="ph-pop absolute -right-1.5 -top-1.5 grid size-3 place-items-center rounded-full bg-danger text-primary-foreground">
          <X className="size-2" strokeWidth={3} />
        </span>
      )}
    </span>
  );
}

/**
 * The app loads online (navigation from the network first, assets from the cache first), the
 * connection drops, and it loads again: the navigation falls back to the cache.
 */
function FitOffline() {
  return (
    <div className="relative flex h-full items-center justify-center gap-3 px-4 pb-6 pt-5">
      <Phone className="w-[5.5rem]">
        <div className="flex items-center justify-between">
          <span className="font-mono text-micro text-foreground">FitPal</span>
          <span className="relative size-3">
            <Wifi style={vars({ "--t": "2.1s" })} className="pvc-out absolute inset-0 size-3 text-accent-text" />
            <WifiOff style={vars({ "--d": "2s" })} className="pvc-fade absolute inset-0 size-3 text-danger" />
          </span>
        </div>
        <div style={vars({ "--d": "2s", "--t": "1.3s" })} className="pvc-reload mt-2 space-y-1.5">
          <span className="block h-1.5 w-full rounded-sm bg-muted" />
          <span className="block h-1.5 w-3/4 rounded-sm bg-muted" />
          <span className="block h-6 rounded-md bg-accent-soft" />
          <span className="block h-1.5 w-1/2 rounded-sm bg-muted" />
        </div>
        <span
          style={vars({ "--d": "3.3s" })}
          className="ph-pop absolute -bottom-2 -right-2 grid size-5 place-items-center rounded-full border border-primary/50 bg-card text-accent-text shadow-e1"
        >
          <Check className="size-3" />
        </span>
      </Phone>

      <div className="min-w-0 max-w-[11rem] flex-1 rounded-lg border border-border bg-card p-2 shadow-e1">
        <Label>service worker</Label>
        <div className="mt-2 space-y-1.5">
          <div className="flex items-center gap-1">
            <span className="w-[4.25rem] shrink-0 font-mono text-micro text-foreground">navigation</span>
            <Source Icon={Wifi} lit="0.4s" blink="1.7s" fail="2.4s" />
            <ChevronRight className="size-3 shrink-0 text-muted-foreground" />
            <Source Icon={HardDrive} lit="2.9s" />
          </div>
          <div className="flex items-center gap-1">
            <span className="w-[4.25rem] shrink-0 font-mono text-micro text-foreground">assets</span>
            <Source Icon={HardDrive} lit="0.7s" />
          </div>
        </div>
      </div>

      <Caption>
        <span style={vars({ "--t": "2.1s" })} className="ph-cap-out absolute inset-0">
          online: navigation network-first
        </span>
        <span style={vars({ "--t": "0.6s", "--d": "2s" })} className="ph-cap-in absolute inset-0">
          offline: served from the cache
        </span>
      </Caption>
      <Illustration />
    </div>
  );
}

// ── registry ────────────────────────────────────────────────────────────────────────────────────

export const OPS_VISUALS: Record<string, () => JSX.Element> = {
  "observability-platform-scrape": ObsScrape,
  "observability-platform-alerts": ObsAlerts,
  "observability-platform-mttd": ObsMttd,
  "auth0-migration-cutover": Auth0Cutover,
  "auth0-migration-cognito": Auth0Cognito,
  "fitpal-local": FitLocal,
  "fitpal-offline": FitOffline,
};
