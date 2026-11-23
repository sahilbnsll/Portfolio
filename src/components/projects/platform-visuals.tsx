import "./platform-visuals.css";
import Image from "@/components/ui/image";
import type { CSSProperties, ReactNode } from "react";
import {
  Archive,
  ChartColumn,
  Check,
  ChevronRight,
  Database,
  FolderLock,
  GitMerge,
  GitPullRequest,
  Hourglass,
  KeyRound,
  Lock,
  MousePointerClick,
  Package,
  Server,
  Tag,
  Timer,
  TrendingDown,
  User,
  UserCheck,
  X,
  Zap,
} from "lucide-react";
import { Illustration, vars } from "@/components/projects/visual-kit";
import { getToolIcon } from "@/lib/tool-icons";

/**
 * "What I built" pictures for four infrastructure projects: the merchant SFTP platform, the data
 * pipeline, the Terraform migration and the CI/CD rework. Each one plays the mechanism that was built
 * as a short story, like the JSM pictures (jsm-visuals.tsx): decorative (`aria-hidden` on the
 * PlayCard panel), theme tokens only, motion from CSS (`platform-visuals.css`, `pvb-*`, plus the shared
 * `ph-pop` and `ph-cap-*` from globals.css), transform and opacity only, resting on the finished picture.
 *
 * Every word and number on a panel comes from that project's entry in `src/data/projects.json`; grey
 * bars and blank boxes stand in for anything the entry does not name. The source is split into one
 * section per project (`@project <slug>` comments) so `src/lib/platform-visuals.test.ts` can check that
 * each number in a section belongs to that project. Geometry and timing live only in `className`,
 * `style` and `vars(...)`, and must never carry a fact.
 */

/** Mono micro label (column heads), as in the JSM pictures. */
function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`font-mono text-micro tracking-widest text-muted-foreground ${className}`}>{children}</p>;
}

/** A tool's logo on a small white plate (the local SVGs behind `getToolIcon`). */
function Logo({ tool }: { tool: string }) {
  const icon = getToolIcon(tool);
  if (!icon) return null;
  return (
    <span className="relative size-4 shrink-0 overflow-hidden rounded-sm bg-white ring-1 ring-border/60">
      <Image src={icon.url} alt="" fill sizes="16px" className="object-contain p-px" />
    </span>
  );
}

/** The one-line caption at the bottom of a panel. Its spans take turns: `ph-cap-out`, `ph-cap-blink`, `ph-cap-in`. */
function Caption({ children }: { children: ReactNode }) {
  return <p className="absolute inset-x-3 bottom-1.5 h-3.5 whitespace-nowrap text-center font-mono text-micro text-muted-foreground">{children}</p>;
}

/** A caption line: `kind` picks how it takes its turn, `style` carries `--t` / `--d`. */
function Cap({ kind, style, children }: { kind: "out" | "blink" | "in"; style: CSSProperties; children: ReactNode }) {
  return (
    <span style={style} className={`ph-cap-${kind} absolute inset-x-0`}>
      {children}
    </span>
  );
}

/** A green ring that flashes around its parent when something arrives (parent must be `relative`). */
function Flash({ style, round = "rounded-lg" }: { style: CSSProperties; round?: string }) {
  return <span style={style} className={`pvb-glow pointer-events-none absolute -inset-0.5 ring-2 ring-primary/50 ${round}`} />;
}

// @project merchant-platform ─────────────────────────────────────────────────────────────────────

const TENANTS = ["north", "middle", "south"]; // placeholder tenants, only used as keys

/** Merchants connect to one SFTP gateway on EC2 and each lands in its own chroot-jailed folder. */
function MerchantGateway() {
  return (
    <div className="relative flex h-full flex-col justify-center px-4 pb-6 pt-5">
      <div className="mx-auto flex w-full max-w-[24rem]">
        <div className="w-[4.5rem] shrink-0">
          <Label>merchants</Label>
          <div className="mt-1.5 space-y-1.5">
            {TENANTS.map((t, i) => (
              <div
                key={t}
                style={vars({ "--d": `${0.1 + i * 0.12}s` })}
                className="ph-pop flex h-6 items-center gap-1 rounded-md border border-border bg-card px-1.5 shadow-e1"
              >
                <User className="size-3 shrink-0 text-muted-foreground" />
                <span className="h-1.5 flex-1 rounded-sm bg-muted" />
              </div>
            ))}
          </div>
        </div>

        <div className="w-5 shrink-0">
          <div className="h-3.5" />
          <div className="mt-1.5 space-y-1.5">
            {TENANTS.map((t, i) => (
              <div key={t} className="relative h-6">
                <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
                <span
                  style={vars({ "--d": `${0.55 + i * 0.3}s`, "--t": "0.6s", "--x": "0.875rem" })}
                  className="pvb-run-x absolute left-0 top-[calc(50%-0.1875rem)] size-1.5 rounded-full bg-primary"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="w-[4.5rem] shrink-0">
          <Label className="text-center">sftp</Label>
          <div className="relative mt-1.5 flex h-[5.25rem] flex-col items-center justify-center gap-1 rounded-lg border border-border bg-card shadow-e1">
            <Flash style={vars({ "--d": "0.8s", "--t": "1.8s" })} />
            <Server className="size-4 text-muted-foreground" />
            <span className="font-mono text-micro text-foreground">EC2</span>
            <span style={vars({ "--d": "4.1s" })} className="ph-pop rounded bg-primary px-1 font-mono text-micro text-primary-foreground">
              99.99%
            </span>
          </div>
        </div>

        <div className="w-5 shrink-0">
          <div className="h-3.5" />
          <div className="mt-1.5 space-y-1.5">
            {TENANTS.map((t, i) => (
              <div key={t} className="relative h-6">
                <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
                <span
                  style={vars({ "--d": `${1.25 + i * 0.3}s`, "--t": "0.6s", "--x": "0.875rem" })}
                  className="pvb-run-x absolute left-0 top-[calc(50%-0.1875rem)] size-1.5 rounded-full bg-primary"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <Label>chroot</Label>
          <div className="relative mt-1.5 space-y-1.5">
            {TENANTS.map((t, i) => (
              <div key={t} className="relative">
                <Flash style={vars({ "--d": `${1.7 + i * 0.3}s` })} />
                <div className="relative flex h-6 items-center gap-1.5 rounded-md border border-border bg-card px-1.5">
                  {/* The folder turns green when its merchant lands in it. */}
                  <span
                    style={vars({ "--d": `${1.7 + i * 0.3}s`, "--t": "0.4s" })}
                    className="pvb-fade absolute -inset-px rounded-md border border-primary/30 bg-accent-soft"
                  />
                  <FolderLock className="relative size-3 shrink-0 text-accent-text" />
                  <span className="relative h-1.5 flex-1 rounded-sm bg-primary/30" />
                </div>
              </div>
            ))}
            {/* The middle merchant reaches for the folder above and is stopped at the jail's wall. */}
            <span
              style={vars({ "--d": "3s", "--t": "1.1s", "--y": "-0.625rem" })}
              className="pvb-bump absolute right-3 top-[2.4375rem] size-1.5 rounded-full bg-danger"
            />
            <span
              style={vars({ "--d": "3.25s", "--t": "1.2s" })}
              className="pvb-blink absolute right-2 top-5 grid size-3.5 place-items-center rounded-full bg-danger-soft text-danger-text ring-1 ring-danger/40"
            >
              <X className="size-2.5" />
            </span>
          </div>
        </div>
      </div>

      <Caption>
        <Cap kind="out" style={vars({ "--t": "2.8s" })}>
          one SFTP gateway on EC2
        </Cap>
        <Cap kind="blink" style={vars({ "--t": "1.8s", "--d": "2.6s" })}>
          no way out of a chroot jail
        </Cap>
        <Cap kind="in" style={vars({ "--t": "0.6s", "--d": "4.3s" })}>
          500+ merchants, each in its own jail
        </Cap>
      </Caption>
      <Illustration />
    </div>
  );
}

const PROVISION = [
  { Icon: User, label: "user" },
  { Icon: KeyRound, label: "password" },
  { Icon: FolderLock, label: "chroot" },
];

/** A supplier creates a feed; a script creates the user, password and chroot jail; the new merchant gets its key. */
function MerchantProvisioning() {
  return (
    <div className="relative flex h-full items-center px-4 pb-6 pt-5">
      <div className="w-[42%] shrink-0 rounded-lg border border-border bg-card p-2.5 shadow-e1">
        <Label>supplier</Label>
        <div className="mt-2 space-y-1">
          <div className="flex h-4 items-center gap-1.5">
            <User className="size-3 shrink-0 text-muted-foreground" />
            <span className="h-1.5 flex-1 rounded-sm bg-muted" />
          </div>
          <div style={vars({ "--d": "3.2s" })} className="pvb-in flex h-4 items-center gap-1.5">
            <User className="size-3 shrink-0 text-accent-text" />
            <span className="h-1.5 flex-1 rounded-sm bg-primary/40" />
            <KeyRound className="size-3 shrink-0 text-accent-text" />
          </div>
        </div>
        <span
          style={vars({ "--d": "0.4s" })}
          className="pvb-press mt-2.5 flex h-6 items-center justify-center rounded-md bg-primary font-mono text-micro font-semibold text-primary-foreground"
        >
          new feed
        </span>
      </div>

      <div className="relative mx-1 flex w-4 shrink-0 items-center self-stretch">
        <ChevronRight className="size-4 text-muted-foreground" />
        <span
          style={vars({ "--d": "0.75s", "--t": "0.6s", "--x": "0.625rem" })}
          className="pvb-run-x absolute left-0 top-[calc(50%-0.1875rem)] size-1.5 rounded-full bg-primary"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="rounded-lg border border-border bg-card p-2.5 shadow-e1">
          <Label>provision</Label>
          <ul className="mt-2 space-y-1.5">
            {PROVISION.map(({ Icon, label }, i) => (
              <li key={label} className="flex items-center gap-1.5 font-mono text-micro text-foreground">
                <Icon className="size-3 shrink-0 text-muted-foreground" />
                <span className="flex-1">{label}</span>
                <Check style={vars({ "--d": `${1.35 + i * 0.35}s` })} className="ph-pop size-3 shrink-0 text-accent-text" />
              </li>
            ))}
          </ul>
        </div>
        <span
          style={vars({ "--d": "2.6s" })}
          className="ph-pop mt-2 inline-flex items-center gap-1 rounded-md border border-primary/40 bg-accent-soft px-1.5 py-px font-mono text-micro text-accent-text"
        >
          <Timer className="size-3" />
          &lt;5 minutes
        </span>
      </div>

      <Caption>
        <Cap kind="out" style={vars({ "--t": "2.9s" })}>
          a supplier creates a feed…
        </Cap>
        <Cap kind="in" style={vars({ "--t": "0.6s", "--d": "2.8s" })}>
          …credentials auto-generated
        </Cap>
      </Caption>
      <Illustration />
    </div>
  );
}

const PACKETS = ["first", "second"]; // two dots per path, only used as keys

/** S3 traffic leaves the NAT Gateway path for a VPC endpoint, and the AWS bill drops. */
function MerchantS3() {
  return (
    <div className="relative flex h-full flex-col justify-center px-4 pb-6 pt-5">
      <div className="mx-auto flex w-full max-w-[24rem] items-stretch">
        <div className="flex w-12 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-border bg-card shadow-e1">
          <Server className="size-4 text-muted-foreground" />
          <span className="font-mono text-micro text-foreground">EC2</span>
        </div>

        <div className="min-w-0 flex-1 space-y-2 py-1">
          {/* Before: through the NAT Gateway, which costs. Dimmed once it is replaced. */}
          <div style={vars({ "--d": "2s", "--o": "0.35" })} className="pvb-dim relative flex h-8 items-center justify-center">
            <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
            {PACKETS.map((k, i) => (
              <span
                key={k}
                style={vars({ "--d": `${0.3 + i * 0.55}s`, "--t": "1s", "--x": "100%" })}
                className="pvb-run-x absolute inset-y-0 left-0 w-[calc(100%-0.375rem)]"
              >
                <span className="absolute left-0 top-[calc(50%-0.1875rem)] size-1.5 rounded-full bg-muted-foreground" />
              </span>
            ))}
            <span className="relative flex items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-micro text-foreground">
              NAT Gateway <span className="font-semibold text-warn-text">$</span>
            </span>
          </div>

          {/* After: through a VPC endpoint. */}
          <div style={vars({ "--d": "2.1s" })} className="pvb-fade relative flex h-8 items-center justify-center">
            <span className="absolute inset-x-0 top-1/2 h-px bg-primary/50" />
            {PACKETS.map((k, i) => (
              <span
                key={k}
                style={vars({ "--d": `${2.6 + i * 0.5}s`, "--t": "0.9s", "--x": "100%" })}
                className="pvb-run-x absolute inset-y-0 left-0 w-[calc(100%-0.375rem)]"
              >
                <span className="absolute left-0 top-[calc(50%-0.1875rem)] size-1.5 rounded-full bg-primary" />
              </span>
            ))}
            <span className="relative rounded-md border border-primary/40 bg-accent-soft px-1.5 py-0.5 font-mono text-micro text-accent-text">
              <Flash style={vars({ "--d": "2.7s" })} round="rounded-lg" />
              VPC endpoint
            </span>
          </div>
        </div>

        <div className="flex w-12 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-border bg-card shadow-e1">
          <Archive className="size-4 text-muted-foreground" />
          <span className="font-mono text-micro text-foreground">S3</span>
        </div>
      </div>

      <span
        style={vars({ "--d": "3.7s" })}
        className="ph-pop mt-2 flex items-center gap-1 self-center rounded-md border border-primary/40 bg-accent-soft px-1.5 py-px font-mono text-micro text-accent-text"
      >
        <TrendingDown className="size-3" />
        $40k/year
      </span>

      <Caption>
        <Cap kind="out" style={vars({ "--t": "2.5s" })}>
          S3 traffic via the NAT Gateway…
        </Cap>
        <Cap kind="in" style={vars({ "--t": "0.6s", "--d": "2.3s" })}>
          …now via VPC endpoints
        </Cap>
      </Caption>
      <Illustration />
    </div>
  );
}

// @project data-pipeline ─────────────────────────────────────────────────────────────────────────

const SOURCES = [
  { db: "MySQL", tool: "Sling" },
  { db: "MongoDB", tool: "DLT" },
];
const VIEWS = ["orders_data", "product_data"];

/** One Dagster run: Sling and DLT extract, raw tables load into ClickHouse, dbt builds the views. */
function PipelineElt() {
  return (
    <div className="relative flex h-full flex-col justify-center px-4 pb-6 pt-5">
      <div className="mx-auto w-full max-w-[18rem]">
        <div className="flex items-center gap-1.5">
          <Logo tool="Dagster" />
          <span className="shrink-0 font-mono text-micro text-foreground">Dagster Cloud</span>
          <span className="relative h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
            <span style={vars({ "--d": "0.2s", "--t": "3s" })} className="pvb-crawl absolute inset-0 rounded-full bg-primary/70" />
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2">
          {SOURCES.map(({ db, tool }, i) => (
            <div key={db} className="flex flex-col items-center">
              <span className="relative flex h-6 items-center gap-1 rounded-md border border-border bg-card px-1.5 font-mono text-micro text-foreground shadow-e1">
                <Flash style={vars({ "--d": `${0.3 + i * 0.15}s` })} />
                <Logo tool={db} />
                {db}
              </span>
              <span className="relative h-4 w-px bg-border">
                <span
                  style={vars({ "--d": `${0.65 + i * 0.15}s`, "--t": "0.6s", "--y": "0.625rem" })}
                  className="pvb-run-y absolute left-[-0.15625rem] top-0 size-1.5 rounded-full bg-primary"
                />
                <span className="absolute left-1.5 top-px font-mono text-micro leading-none text-muted-foreground">{tool}</span>
              </span>
            </div>
          ))}
        </div>

        <div className="relative mx-[calc(25%-0.75rem)] flex h-6 items-center gap-1 rounded-md border border-border bg-card px-1.5 font-mono text-micro text-accent-text shadow-e1">
          {/* Turns green once the raw tables have landed. */}
          <span style={vars({ "--d": "1.35s", "--t": "0.4s" })} className="pvb-fade absolute -inset-px rounded-md border border-primary/40 bg-accent-soft" />
          <Flash style={vars({ "--d": "1.35s" })} />
          <Logo tool="ClickHouse" />
          <span className="relative flex-1">ClickHouse</span>
          <Check style={vars({ "--d": "1.55s" })} className="ph-pop relative size-3 shrink-0" />
        </div>

        <div className="relative grid h-5 grid-cols-2">
          {VIEWS.map((v, i) => (
            <span key={v} className="relative mx-auto h-full w-px bg-border">
              <span
                style={vars({ "--d": `${2.05 + i * 0.1}s`, "--t": "0.55s", "--y": "0.875rem" })}
                className="pvb-run-y absolute left-[-0.15625rem] top-0 size-1.5 rounded-full bg-primary"
              />
            </span>
          ))}
          <span
            style={vars({ "--d": "1.85s" })}
            className="ph-pop absolute inset-x-0 top-0 mx-auto flex h-full w-fit items-center font-mono text-micro text-muted-foreground"
          >
            dbt
          </span>
        </div>

        <div className="grid grid-cols-2">
          {VIEWS.map((v, i) => (
            <div key={v} className="flex justify-center">
              <span
                style={vars({ "--d": `${2.55 + i * 0.12}s` })}
                className="ph-pop rounded-md border border-primary/40 bg-accent-soft px-1.5 py-0.5 font-mono text-micro text-accent-text"
              >
                {v}
              </span>
            </div>
          ))}
        </div>
      </div>

      <Caption>
        <Cap kind="out" style={vars({ "--t": "1.7s" })}>
          Sling every 6h · DLT full sync
        </Cap>
        <Cap kind="blink" style={vars({ "--t": "1.4s", "--d": "1.5s" })}>
          raw tables land in ClickHouse
        </Cap>
        <Cap kind="in" style={vars({ "--t": "0.6s", "--d": "2.75s" })}>
          dbt views, all run by Dagster
        </Cap>
      </Caption>
      <Illustration />
    </div>
  );
}

// Placeholder bar heights for the dashboard chart (not data).
const BAR_CLASS = ["h-[45%]", "h-[70%]", "h-[55%]", "h-[85%]", "h-[60%]", "h-full", "h-[75%]", "h-[50%]"];

/** The same dashboard query: minutes on a row-based store, sub-100ms on ClickHouse. */
function PipelineLatency() {
  return (
    <div className="relative flex h-full flex-col justify-center gap-2 px-4 pb-6 pt-5">
      <div className="rounded-lg border border-border bg-card p-2 shadow-e1">
        <div className="flex items-center gap-1.5">
          <ChartColumn className="size-3 text-muted-foreground" />
          <Label>Metabase</Label>
          <Check style={vars({ "--d": "0.7s" })} className="ph-pop ml-auto size-3 text-accent-text" />
        </div>
        <div className="mt-1.5 flex h-7 items-end gap-1">
          {BAR_CLASS.map((h, i) => (
            <span key={h} style={vars({ "--d": `${0.65 + i * 0.05}s` })} className={`pvb-rise flex-1 rounded-t-sm bg-primary/60 ${h}`} />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="flex w-[5.5rem] shrink-0 items-center gap-1 font-mono text-micro text-muted-foreground">
          <Database className="size-3.5 shrink-0" />
          row-based
        </span>
        <span className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-sm bg-muted">
          <span
            style={{ width: "35%", ...vars({ "--d": "0.3s", "--t": "4s" }) }}
            className="pvb-crawl absolute inset-y-0 left-0 rounded-sm bg-muted-foreground/40"
          />
        </span>
        <span className="flex w-[4.75rem] shrink-0 items-center gap-1 font-mono text-micro text-muted-foreground">
          <Hourglass className="size-3 shrink-0" />
          5–10 min
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span className="flex w-[5.5rem] shrink-0 items-center gap-1 font-mono text-micro text-foreground">
          <Logo tool="ClickHouse" />
          ClickHouse
        </span>
        <span className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-sm bg-muted">
          <span style={vars({ "--d": "0.3s", "--t": "0.3s" })} className="pvb-grow absolute inset-0 rounded-sm bg-primary" />
        </span>
        <span className="flex w-[4.75rem] shrink-0 items-center gap-1 font-mono text-micro text-accent-text">
          <Check style={vars({ "--d": "0.6s" })} className="ph-pop size-3 shrink-0" />
          sub-100ms
        </span>
      </div>

      <Caption>
        <Cap kind="out" style={vars({ "--t": "2s" })}>
          a dashboard query…
        </Cap>
        <Cap kind="in" style={vars({ "--t": "0.6s", "--d": "1.9s" })}>
          minutes → sub-100ms
        </Cap>
      </Caption>
      <Illustration />
    </div>
  );
}

// @project iac-migration ─────────────────────────────────────────────────────────────────────────

const RESOURCES = ["first", "second", "third"]; // placeholder resources, only used as keys

/** Resources made by hand (ClickOps, CloudFormation) are imported into Terraform one at a time. */
function IacImport() {
  return (
    <div className="relative flex h-full items-center px-4 pb-6 pt-5">
      <div className="w-[42%] shrink-0">
        <div className="flex h-4 items-center gap-1">
          <MousePointerClick className="size-3.5 shrink-0 text-muted-foreground" />
          <Logo tool="AWS CloudFormation" />
          <Label>ClickOps</Label>
        </div>
        <div className="mt-2 space-y-1.5">
          {RESOURCES.map((r, i) => (
            <div
              key={r}
              style={vars({ "--d": `${0.6 + i * 0.85}s`, "--o": "0.35" })}
              className="pvb-dim flex h-6 items-center rounded-md border border-dashed border-input bg-card px-2"
            >
              <span className="h-1.5 w-4/5 rounded-sm bg-muted-foreground/30" />
            </div>
          ))}
        </div>
      </div>

      <div className="w-6 shrink-0">
        <div className="h-4" />
        <div className="mt-2 space-y-1.5">
          {RESOURCES.map((r, i) => (
            <div key={r} className="relative h-6">
              <span className="absolute inset-x-1 top-1/2 h-px bg-border" />
              <span
                style={vars({ "--d": `${0.5 + i * 0.85}s`, "--t": "0.55s", "--x": "0.625rem" })}
                className="pvb-run-x absolute left-1 top-[calc(50%-0.1875rem)] size-1.5 rounded-full bg-primary"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex h-4 items-center gap-1">
          <Logo tool="Terraform" />
          <Label>Terraform</Label>
        </div>
        <div className="mt-2 space-y-1.5">
          {RESOURCES.map((r, i) => (
            <div
              key={r}
              style={vars({ "--d": `${0.95 + i * 0.85}s` })}
              className="pvb-in flex h-6 items-center gap-1.5 rounded-md border border-primary/40 bg-accent-soft px-2"
            >
              <span className="h-1.5 flex-1 rounded-sm bg-primary/40" />
              <Check style={vars({ "--d": `${1.25 + i * 0.85}s` })} className="ph-pop size-3 shrink-0 text-accent-text" />
            </div>
          ))}
        </div>
      </div>

      <Caption>
        <Cap kind="out" style={vars({ "--t": "3.5s" })}>
          terraform import, incrementally
        </Cap>
        <Cap kind="in" style={vars({ "--t": "0.6s", "--d": "3.4s" })}>
          full AWS coverage, 40% lower MTTR
        </Cap>
      </Caption>
      <Illustration />
    </div>
  );
}

const CHECKS = ["fmt", "validate", "plan"];
const TRAIL = ["older", "oldest"]; // earlier audit entries, only used as keys

/** A pull request is checked and approved, then Terraform Cloud applies it under a lock and logs it. */
function IacReview() {
  return (
    <div className="relative flex h-full items-center px-4 pb-6 pt-5">
      <div className="w-[46%] shrink-0 rounded-lg border border-border bg-card p-2.5 shadow-e1">
        <div className="flex items-center gap-1.5">
          <GitPullRequest className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="h-1.5 flex-1 rounded-sm bg-muted" />
        </div>
        <ul className="mt-2 space-y-1">
          {CHECKS.map((c, i) => (
            <li key={c} className="flex items-center gap-1.5 font-mono text-micro text-foreground">
              <span className="relative grid size-3 shrink-0 place-items-center">
                <span className="absolute inset-0 rounded-full border border-input" />
                <Check style={vars({ "--d": `${0.45 + i * 0.4}s` })} className="ph-pop relative size-3 text-accent-text" />
              </span>
              {c}
            </li>
          ))}
        </ul>
        <div
          style={vars({ "--d": "1.85s" })}
          className="pvb-in mt-2 flex items-center gap-1.5 rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-micro text-accent-text"
        >
          <UserCheck className="size-3 shrink-0" />
          approved
        </div>
      </div>

      <div className="mx-1 flex w-5 shrink-0 flex-col items-center justify-center gap-1 self-stretch">
        <GitMerge className="size-3.5 text-muted-foreground" />
        <span className="relative h-px w-full bg-border">
          <span
            style={vars({ "--d": "2.35s", "--t": "0.5s", "--x": "0.875rem" })}
            className="pvb-run-x absolute left-0 top-[-0.15625rem] size-1.5 rounded-full bg-primary"
          />
        </span>
      </div>

      <div className="relative min-w-0 flex-1 rounded-lg border border-border bg-card p-2.5 shadow-e1">
        <Flash style={vars({ "--d": "2.75s" })} />
        <div className="flex items-center gap-1">
          <Logo tool="Terraform" />
          <span className="font-mono text-micro text-foreground">apply</span>
          <Lock style={vars({ "--d": "2.8s" })} className="ph-pop ml-auto size-3 shrink-0 text-muted-foreground" />
          <Check style={vars({ "--d": "3.15s" })} className="ph-pop size-3 shrink-0 text-accent-text" />
        </div>
        <Label className="mt-2">audit trail</Label>
        <div className="mt-1.5 space-y-1">
          <div style={vars({ "--d": "3.4s" })} className="pvb-in flex items-center gap-1">
            <span className="size-1.5 shrink-0 rounded-full bg-primary" />
            <span className="h-1.5 flex-1 rounded-sm bg-primary/40" />
          </div>
          {TRAIL.map((a) => (
            <div key={a} className="flex items-center gap-1">
              <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
              <span className="h-1.5 flex-1 rounded-sm bg-muted" />
            </div>
          ))}
        </div>
      </div>

      <Caption>
        <Cap kind="out" style={vars({ "--t": "2.1s" })}>
          fmt, validate, plan on every PR
        </Cap>
        <Cap kind="blink" style={vars({ "--t": "1.5s", "--d": "1.9s" })}>
          a human approves the plan
        </Cap>
        <Cap kind="in" style={vars({ "--t": "0.6s", "--d": "3.35s" })}>
          applied with a lock, audited
        </Cap>
      </Caption>
      <Illustration />
    </div>
  );
}

// @project cicd-optimization ─────────────────────────────────────────────────────────────────────

/** One row of the workflow timeline: a job name and its track. */
function Lane({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-[4.25rem] shrink-0 font-mono text-micro text-muted-foreground">{name}</span>
      <div className="relative h-3 min-w-0 flex-1">{children}</div>
    </div>
  );
}

// Each job's bar: where it sits in parallel (left, width, % of the track), how far right it started
// when the jobs ran one after another (--x, % of its own width), when it appears (--a) and passes (--c).
const JOBS = [
  { name: "unit", geo: vars({ left: "20%", width: "24%", "--x": "0%", "--a": "0.9s", "--c": "3.5s", "--d": "2s" }) },
  { name: "smoke", geo: vars({ left: "20%", width: "18%", "--x": "144%", "--a": "1.15s", "--c": "3.6s", "--d": "2s" }) },
  { name: "terraform", geo: vars({ left: "20%", width: "26%", "--x": "177%", "--a": "1.4s", "--c": "3.7s", "--d": "2s" }) },
];

/** The checks that ran one after another now run side by side (matrix), on a shared cache, then merge opens. */
function CicdMatrix() {
  return (
    <div className="relative flex h-full flex-col justify-center px-4 pb-6 pt-5">
      <div className="mx-auto w-full max-w-[24rem]">
        <div className="flex items-center gap-1.5">
          <Logo tool="GitHub Actions" />
          <span className="font-mono text-micro text-foreground">GitHub Actions</span>
          <span className="rounded border border-border px-1 font-mono text-micro text-muted-foreground">matrix</span>
        </div>
        <div className="mt-2.5 space-y-1.5">
          <Lane name="build">
            <span style={{ width: "16%", ...vars({ "--d": "0.2s", "--t": "0.6s" }) }} className="pvb-grow absolute inset-y-0 left-0 rounded-sm bg-primary/70" />
            <span style={{ left: "16%" }} className="absolute inset-y-0 flex items-center pl-1">
              <Package style={vars({ "--d": "2.1s" })} className="ph-pop size-3 text-accent-text" />
            </span>
          </Lane>
          {JOBS.map(({ name, geo }) => (
            <Lane key={name} name={name}>
              <div style={geo} className="pvb-slide absolute inset-y-0">
                <div style={vars({ "--d": "var(--a)" })} className="pvb-fade absolute inset-0">
                  <span className="absolute inset-0 rounded-sm bg-muted-foreground/25" />
                  <span style={vars({ "--d": "2.85s", "--t": "0.7s" })} className="pvb-grow absolute inset-0 rounded-sm bg-primary/70" />
                  <span className="absolute inset-y-0 left-full flex items-center pl-1">
                    <Check style={vars({ "--d": "var(--c)" })} className="ph-pop size-3 text-accent-text" />
                  </span>
                </div>
              </div>
            </Lane>
          ))}
          <Lane name="gate">
            <span style={{ left: "52%" }} className="absolute inset-y-0 flex items-center">
              <span className="relative flex h-4 items-center gap-1 rounded border border-border bg-card px-1 font-mono text-micro text-foreground">
                <Flash style={vars({ "--d": "3.85s" })} round="rounded-md" />
                <span className="relative grid size-3 place-items-center">
                  <Lock style={vars({ "--d": "3.75s" })} className="pvb-out absolute size-3 text-muted-foreground" />
                  <GitMerge style={vars({ "--d": "3.85s" })} className="ph-pop size-3 text-accent-text" />
                </span>
                merge
              </span>
            </span>
          </Lane>
        </div>
      </div>

      <Caption>
        <Cap kind="out" style={vars({ "--t": "2.1s" })}>
          before: one job after another
        </Cap>
        <Cap kind="blink" style={vars({ "--t": "1.9s", "--d": "1.9s" })}>
          now: in parallel, cache reused
        </Cap>
        <Cap kind="in" style={vars({ "--t": "0.6s", "--d": "3.8s" })}>
          all checks green, then merge
        </Cap>
      </Caption>
      <Illustration />
    </div>
  );
}

// The days of one week, as blank cells; `weekly` marks the one release a week from before.
const WEEK = [{ k: "a" }, { k: "b" }, { k: "c" }, { k: "d" }, { k: "e" }, { k: "f" }, { k: "g", weekly: true }];

/** Releases go from about one a week to one a day, each with a semantic version tag. */
function CicdRelease() {
  return (
    <div className="relative flex h-full flex-col justify-center px-4 pb-6 pt-5">
      <div className="mx-auto w-full max-w-[24rem] space-y-2">
        <div className="flex items-center gap-2">
          <span className="w-[5.25rem] shrink-0 font-mono text-micro text-muted-foreground">~1x per week</span>
          <div className="grid min-w-0 flex-1 grid-cols-7 gap-1">
            {WEEK.map(({ k, weekly }) => (
              <span key={k} className="grid h-6 place-items-center rounded-md border border-border bg-card">
                {weekly && <Tag style={vars({ "--d": "0.35s" })} className="ph-pop size-3 text-muted-foreground" />}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-[5.25rem] shrink-0 font-mono text-micro text-foreground">daily</span>
          <div className="grid min-w-0 flex-1 grid-cols-7 gap-1">
            {WEEK.map(({ k }, i) => (
              <span key={k} className="relative grid h-6 place-items-center rounded-md border border-border bg-card">
                <span
                  style={vars({ "--d": `${1 + i * 0.2}s`, "--t": "0.35s" })}
                  className="pvb-fade absolute -inset-px rounded-md border border-primary/40 bg-accent-soft"
                />
                <Tag style={vars({ "--d": `${1 + i * 0.2}s` })} className="ph-pop relative size-3 text-accent-text" />
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
          <span
            style={vars({ "--d": "2.8s" })}
            className="ph-pop flex items-center gap-1 rounded-md border border-border bg-card px-1.5 py-px font-mono text-micro text-foreground"
          >
            <Tag className="size-3 text-muted-foreground" />
            vX.Y.Z
          </span>
          <span
            style={vars({ "--d": "3.3s" })}
            className="ph-pop flex items-center gap-1 rounded-md border border-primary/40 bg-accent-soft px-1.5 py-px font-mono text-micro text-accent-text"
          >
            <Zap className="size-3" />
            30% faster deployments
          </span>
        </div>
      </div>

      <Caption>
        <Cap kind="out" style={vars({ "--t": "2.7s" })}>
          releases went from weekly…
        </Cap>
        <Cap kind="in" style={vars({ "--t": "0.6s", "--d": "2.6s" })}>
          …to daily, semver-tagged
        </Cap>
      </Caption>
      <Illustration />
    </div>
  );
}

export const PLATFORM_VISUALS: Record<string, () => JSX.Element> = {
  "merchant-platform-gateway": MerchantGateway,
  "merchant-platform-provisioning": MerchantProvisioning,
  "merchant-platform-s3-endpoint": MerchantS3,
  "data-pipeline-elt": PipelineElt,
  "data-pipeline-latency": PipelineLatency,
  "iac-migration-import": IacImport,
  "iac-migration-review": IacReview,
  "cicd-optimization-matrix": CicdMatrix,
  "cicd-optimization-release": CicdRelease,
};
