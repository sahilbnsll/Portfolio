/**
 * The AWS savings estimator (/aws-savings): what a bill could lose, step by step. A range, not a
 * quote. The steps are the ones Sahil used to cut AWS spend, and every assumption behind them is
 * shown on the page next to the result, so nothing here is hidden.
 *
 * Prices are AWS list prices for three regions, read from AWS's public price lists in December 2026.
 */

export const LINES = [
  { id: "ec2", label: "EC2 instances", hint: "Including the nodes under EKS and ECS" },
  { id: "fargate", label: "Fargate", hint: "ECS and EKS tasks without servers" },
  { id: "lambda", label: "Lambda", hint: "" },
  { id: "db", label: "Databases and caches", hint: "RDS, Aurora, ElastiCache, OpenSearch, Redshift" },
  { id: "ebs", label: "EBS volumes and snapshots", hint: "Inside “EC2-Other” in Cost Explorer" },
  { id: "s3", label: "S3", hint: "" },
  { id: "nat", label: "NAT gateways", hint: "Inside “EC2-Other” in Cost Explorer" },
  { id: "network", label: "Network", hint: "Load balancers, public IPs, data transfer" },
  { id: "logs", label: "CloudWatch", hint: "Logs, metrics and alarms" },
  { id: "committed", label: "Commitments you already pay", hint: "Savings Plans and reserved instances" },
  { id: "other", label: "Everything else", hint: "" },
] as const;

export type LineId = (typeof LINES)[number]["id"];
export type Lines = Record<LineId, number>;

export type LeverId =
  | "cleanup"
  | "extended"
  | "schedule"
  | "rightsizing"
  | "graviton"
  | "spot"
  | "commitments"
  | "gp3"
  | "s3"
  | "endpoints"
  | "logs";

/** When a step can realistically be finished. The year view counts it from the month in PHASE_START. */
export type Phase = "week" | "month" | "quarter";
export const PHASE_START: Record<Phase, number> = { week: 2, month: 3, quarter: 5 };

/** What kind of workloads these are: shares of compute, 0–100. */
export type Setup = {
  /** dev, test and staging */
  nonProd: number;
  /** work that can be interrupted: stateless services, queues, batch, CI */
  flex: number;
  /** runs all day, every day */
  steady: number;
};

/** Things that can be counted exactly. `undefined` means "not known", which is not the same as none. */
export type Counts = {
  /** GB on gp2 volumes */
  gp2Gb?: number;
  /** GB on volumes attached to nothing */
  unattachedGb?: number;
  /** public IPv4 addresses attached to nothing */
  idleIps?: number;
  /** GB a month of S3 and DynamoDB traffic that goes through a NAT gateway */
  natS3Gb?: number;
  /** EKS clusters on extended support */
  eksExtended?: number;
};

/** Read from an imported bill. */
export type Facts = {
  /** RDS and Aurora extended support fees, USD a month */
  rdsExtendedUsd?: number;
  /** share (0–1) of each kind of compute that is on Graviton already, or can't move to it (GPUs) */
  arm?: Partial<Record<"ec2" | "fargate" | "db", number>>;
  /** share (0–1) of EC2 spend that is on Spot already */
  spot?: number;
};

/** "skip": already in place, or doesn't apply. "done": finished as part of this plan. */
export type Status = "skip" | "done";

export type SavingsInput = {
  lines: Partial<Lines>;
  setup?: Partial<Setup>;
  counts?: Counts;
  facts?: Facts;
  status?: Partial<Record<LeverId, Status>>;
  region?: RegionId;
};

/** "measured": counted from the bill or from numbers you gave. "assumed": a typical range. */
export type Basis = "measured" | "assumed" | "part";

export type Lever = {
  id: LeverId;
  label: string;
  what: string;
  phase: Phase;
  /** how long the work takes */
  effort: string;
  /** what could go wrong while doing it */
  risk: string;
  /** the assumption behind the number, in words */
  assumption: string;
  basis: Basis;
  /** a measured amount was more than its line of the bill, so it was cut down to that */
  capped: boolean;
  status?: Status;
  low: number;
  high: number;
};

/** List prices that are the same in every region here, USD. */
export const PRICE = {
  /** per address per hour, in use or not */
  ipv4Hour: 0.005,
  /** the extended support fee per cluster per hour, on top of the usual $0.10 */
  eksExtendedHour: 0.5,
} as const;
export const HOURS = 730;

/**
 * What differs between regions. `arm`: how much less Graviton costs than x86, for EC2 (from
 * m7g/m6i to m7g/m7i) and Fargate. `commit`: a one-year, no-upfront Compute Savings Plan.
 * Everything else here costs or saves the same in all three.
 */
export const REGIONS = {
  "us-east-1": { name: "N. Virginia", gp2: 0.1, gp3: 0.08, natGb: 0.045, arm: { ec2: [0.15, 0.19], fargate: 0.2 }, commit: { ec2: 0.26, fargate: 0.2 } },
  "eu-west-1": { name: "Ireland", gp2: 0.11, gp3: 0.088, natGb: 0.048, arm: { ec2: [0.15, 0.19], fargate: 0.2 }, commit: { ec2: 0.24, fargate: 0.15 } },
  "ap-south-1": { name: "Mumbai", gp2: 0.114, gp3: 0.0912, natGb: 0.056, arm: { ec2: [0.42, 0.45], fargate: 0.44 }, commit: { ec2: 0.26, fargate: 0.2 } },
} as const;
export type RegionId = keyof typeof REGIONS;
export const isRegion = (r: unknown): r is RegionId => typeof r === "string" && Object.hasOwn(REGIONS, r);

/** One-year, no-upfront discounts that are the same everywhere. Databases: Savings Plan to reserved instance. */
export const COMMIT = { lambda: 0.12, db: [0.2, 0.33] } as const;

/** Office hours, 12 a day and 5 days a week, leave 108 of the 168 hours in a week off. */
const OFF_HOURS = 108 / 168;

export const DEFAULT_SETUP: Setup = { nonProd: 20, flex: 20, steady: 60 };

export const MAX_USD = 100_000_000;
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo));

export const emptyLines = (): Lines => Object.fromEntries(LINES.map((l) => [l.id, 0])) as Lines;
export const totalOf = (lines: Partial<Lines>) => LINES.reduce((s, l) => s + clamp(lines[l.id] ?? 0, 0, MAX_USD), 0);

type Pair = [number, number];
const pct = (n: number) => `${Math.round(n)}%`;

/**
 * The estimate. Steps are applied in the order a real plan would run them, each to what the ones
 * before it left, so nothing is counted twice and no line can lose more than it costs. The low and
 * high ends are worked out separately, from beginning to end.
 */
export function estimate(input: SavingsInput) {
  const lines = emptyLines();
  for (const l of LINES) lines[l.id] = clamp(input.lines[l.id] ?? 0, 0, MAX_USD);
  const bill = totalOf(lines);
  const nonProd = clamp(input.setup?.nonProd ?? DEFAULT_SETUP.nonProd, 0, 100);
  const flex = clamp(input.setup?.flex ?? DEFAULT_SETUP.flex, 0, 100);
  const steady = clamp(input.setup?.steady ?? DEFAULT_SETUP.steady, 0, 100 - flex);
  const counts = input.counts ?? {};
  const here = REGIONS[input.region ?? "us-east-1"];
  const facts = input.facts ?? {};
  const status = input.status ?? {};
  const has = (n: number | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;

  // what is left of each line, at the low and the high end
  const left: [Lines, Lines] = [{ ...lines }, { ...lines }];
  const out: Lever[] = [];

  /** Work a step out from what is left. `cut` returns the USD it takes from each line. */
  const step = (
    lever: Omit<Lever, "low" | "high" | "status" | "capped">,
    cut: (left: Lines, end: 0 | 1) => Partial<Lines>,
  ) => {
    const st = status[lever.id];
    const sum: Pair = [0, 0];
    let capped = false;
    if (st !== "skip") {
      for (const end of [0, 1] as const) {
        const c = cut(left[end], end);
        for (const id of Object.keys(c) as LineId[]) {
          const usd = clamp(c[id] ?? 0, 0, left[end][id]);
          if ((c[id] ?? 0) > left[end][id] + 0.5) capped = true;
          left[end][id] -= usd;
          sum[end] += usd;
        }
      }
    }
    // measured amounts are capped by what is left, which can be less at the high end
    out.push({ ...lever, capped, status: st, low: Math.min(...sum), high: Math.max(...sum) });
  };

  const unattached = has(counts.unattachedGb) ? counts.unattachedGb * here.gp3 : undefined;
  const ips = has(counts.idleIps) ? counts.idleIps * PRICE.ipv4Hour * HOURS : undefined;
  step(
    {
      id: "cleanup",
      label: "Delete what nobody uses",
      what: "Volumes, snapshots, public IPs, load balancers and instances that outlived their project.",
      phase: "week",
      effort: "A day",
      risk: "Low: snapshot first",
      basis: unattached !== undefined && ips !== undefined ? "part" : "assumed",
      assumption:
        [
          "2–5% of EC2",
          unattached !== undefined
            ? unattached === 0
              ? "no unattached volumes"
              : `your ${gb(counts.unattachedGb!)} of unattached volumes at $${here.gp3} a GB`
            : "5–15% of EBS",
          ips !== undefined
            ? ips === 0
              ? "no idle public IPs"
              : `your ${count(counts.idleIps!, "idle public IP")} at $${(PRICE.ipv4Hour * HOURS).toFixed(2)} a month each`
            : "2–8% of network spend",
        ].join(", ") + ".",
    },
    (l, e) => ({
      ec2: l.ec2 * [0.02, 0.05][e],
      ebs: unattached ?? l.ebs * [0.05, 0.15][e],
      network: ips ?? l.network * [0.02, 0.08][e],
    }),
  );

  const eks = has(counts.eksExtended) ? counts.eksExtended * PRICE.eksExtendedHour * HOURS : 0;
  const rds = has(facts.rdsExtendedUsd) ? facts.rdsExtendedUsd : 0;
  step(
    {
      id: "extended",
      label: "Leave extended support",
      what: "AWS charges extra to run old Kubernetes, MySQL and PostgreSQL versions. Upgrading ends the fee.",
      phase: "month",
      effort: "A week",
      risk: "Medium: a version upgrade",
      basis: "measured",
      assumption:
        eks + rds > 0
          ? [
              eks > 0 &&
                `${count(counts.eksExtended!, "EKS cluster")} at $${PRICE.eksExtendedHour.toFixed(2)} an hour on top of the usual price`,
              rds > 0 && `${money(rds)} a month of RDS extended support on your bill`,
            ]
              .filter(Boolean)
              .join(", plus ") + "."
          : has(counts.eksExtended)
            ? "None found, so nothing is counted."
            : "Not counted until you say how many clusters are on it, or import a bill.",
    },
    () => ({ other: eks, db: rds }),
  );

  const off = (share: number) => (nonProd / 100) * OFF_HOURS * share;
  step(
    {
      id: "schedule",
      label: "Switch dev and staging off at night",
      what: "Nobody uses them on evenings and weekends, which is 64% of the week.",
      phase: "month",
      effort: "A day",
      risk: "Low: non-production only",
      basis: "assumed",
      assumption: `${pct(nonProd)} of compute is non-production. Half to 80% of it can stop outside office hours; for databases, 30–60%.`,
    },
    (l, e) => ({
      ec2: l.ec2 * off([0.5, 0.8][e]),
      fargate: l.fargate * off([0.5, 0.8][e]),
      db: l.db * off([0.3, 0.6][e]),
    }),
  );

  step(
    {
      id: "rightsizing",
      label: "Rightsize",
      what: "Instances, tasks, functions and databases sized to what they actually use.",
      phase: "month",
      effort: "A week",
      risk: "Medium: watch memory and latency",
      basis: "assumed",
      assumption: "10–20% of EC2, Fargate and databases, 5–10% of Lambda.",
    },
    (l, e) => ({
      ec2: l.ec2 * [0.1, 0.2][e],
      fargate: l.fargate * [0.1, 0.2][e],
      db: l.db * [0.1, 0.2][e],
      lambda: l.lambda * [0.05, 0.1][e],
    }),
  );

  const arm = facts.arm ?? {};
  const [armLow, armHigh] = here.arm.ec2;
  const armFargate = pct(here.arm.fargate * 100);
  const armSays = `Graviton costs ${armLow * 100}–${pct(armHigh * 100)} less on EC2, ${armFargate === "20%" ? "20% less on Fargate and Lambda" : `${armFargate} less on Fargate, 20% less on Lambda`}, 5–10% less on RDS.`;
  const x86 = {
    ec2: 1 - clamp(arm.ec2 ?? 0, 0, 1),
    fargate: 1 - clamp(arm.fargate ?? 0, 0, 1),
    db: 1 - clamp(arm.db ?? 0, 0, 1),
  };
  step(
    {
      id: "graviton",
      label: "Move to Graviton",
      what: "AWS's own ARM processors do the same work for less. Most containers only need rebuilding.",
      phase: "quarter",
      effort: "A few weeks",
      risk: "Medium: test every image on ARM",
      basis: facts.arm ? "part" : "assumed",
      assumption: `30–60% of ${facts.arm ? `what is still on x86 (${pct(x86.ec2 * 100)} of your EC2)` : "compute"} moves. ${armSays}`,
    },
    (l, e) => {
      const moved = [0.3, 0.6][e];
      return {
        ec2: l.ec2 * x86.ec2 * moved * here.arm.ec2[e],
        fargate: l.fargate * x86.fargate * moved * here.arm.fargate,
        lambda: l.lambda * moved * 0.2,
        db: l.db * x86.db * moved * [0.05, 0.1][e],
      };
    },
  );

  // Spot and commitments split the same compute between them (steady + flex never pass 100%), so
  // both are worked out from what is left before either.
  const before: Pair = [left[0].ec2, left[1].ec2];
  const beforeFargate: Pair = [left[0].fargate, left[1].fargate];
  const spotEc2 = Math.max(0, flex / 100 - clamp(facts.spot ?? 0, 0, 1));
  step(
    {
      id: "spot",
      label: "Run interruptible work on Spot",
      what: "Spare AWS capacity at a steep discount, for work that survives a two-minute warning.",
      phase: "quarter",
      effort: "A week",
      risk: "Medium: tasks must restart cleanly",
      basis: facts.spot !== undefined ? "part" : "assumed",
      assumption: `${pct(flex)} of EC2 and Fargate can be interrupted${facts.spot ? `, less the ${pct(facts.spot * 100)} of EC2 already on Spot` : ""}. Spot costs 50–70% less.`,
    },
    (l, e) => ({
      ec2: l.ec2 * spotEc2 * [0.5, 0.7][e],
      fargate: l.fargate * (flex / 100) * [0.5, 0.7][e],
    }),
  );

  step(
    {
      id: "commitments",
      label: "Commit to what never stops",
      what: "A one-year Savings Plan on the compute that is left once the other steps are done.",
      phase: "quarter",
      effort: "An hour",
      risk: "You pay it for a year either way",
      basis: "assumed",
      assumption: `${pct(steady)} of compute never stops, and 70–90% of that is covered. One year with nothing upfront takes ${pct(here.commit.ec2 * 100)} off EC2, ${pct(here.commit.fargate * 100)} off Fargate, 12% off Lambda and 20–33% off databases.`,
    },
    (l, e) => {
      const covered = (steady / 100) * [0.7, 0.9][e];
      return {
        ec2: before[e] * covered * here.commit.ec2,
        fargate: beforeFargate[e] * covered * here.commit.fargate,
        lambda: l.lambda * covered * COMMIT.lambda,
        db: l.db * covered * COMMIT.db[e],
      };
    },
  );

  const gp2 = has(counts.gp2Gb) ? counts.gp2Gb * (here.gp2 - here.gp3) : undefined;
  step(
    {
      id: "gp3",
      label: "Move gp2 volumes to gp3",
      what: "The newer volume type is 20% cheaper. The change happens live, with the disk attached.",
      phase: "week",
      effort: "An hour",
      risk: "Low: no downtime",
      basis: gp2 !== undefined ? "measured" : "assumed",
      assumption:
        gp2 !== undefined
          ? gp2 > 0
            ? `Your ${gb(counts.gp2Gb!)} of gp2, from $${here.gp2} to $${here.gp3} a GB.`
            : "No gp2 volumes, so nothing is counted."
          : "30–60% of EBS spend is still gp2.",
    },
    (l, e) => ({ ebs: gp2 ?? l.ebs * [0.3, 0.6][e] * 0.2 }),
  );

  step(
    {
      id: "s3",
      label: "Tier cold S3 data",
      what: "Data nobody has read for a month moves to a cheaper tier by itself.",
      phase: "month",
      effort: "A day",
      risk: "Low: same API, same speed",
      basis: "assumed",
      assumption:
        "10–25% of S3 spend. Infrequent access costs 46% less than standard, and a quarter to a half of most buckets is cold.",
    },
    (l, e) => ({ s3: l.s3 * [0.1, 0.25][e] }),
  );

  const nat = has(counts.natS3Gb) ? counts.natS3Gb * here.natGb : undefined;
  step(
    {
      id: "endpoints",
      label: "Send S3 traffic around the NAT gateway",
      what: "Gateway endpoints for S3 and DynamoDB are free. Through a NAT gateway, every GB is billed.",
      phase: "week",
      effort: "An hour",
      risk: "Low: off-peak, open connections drop",
      basis: nat !== undefined ? "measured" : "assumed",
      assumption:
        nat !== undefined
          ? `Your ${gb(counts.natS3Gb!)} a month at $${here.natGb} a GB.`
          : "15–40% of NAT spend is S3 and DynamoDB traffic.",
    },
    (l, e) => ({ nat: nat ?? l.nat * [0.15, 0.4][e] }),
  );

  step(
    {
      id: "logs",
      label: "Put logs on a diet",
      what: "Log groups keep everything forever unless told otherwise, and debug lines cost $0.50 a GB to take in.",
      phase: "week",
      effort: "A day",
      risk: "Low: check what audits need",
      basis: "assumed",
      assumption:
        "15–35% of CloudWatch, from retention limits, less debug logging and the cheaper infrequent-access class.",
    },
    (l, e) => ({ logs: l.logs * [0.15, 0.35][e] }),
  );

  const low = out.reduce((s, l) => s + l.low, 0);
  const high = out.reduce((s, l) => s + l.high, 0);
  const done = out.filter((l) => l.status === "done");
  return {
    bill,
    levers: out,
    low,
    high,
    lowPct: bill ? (low / bill) * 100 : 0,
    highPct: bill ? (high / bill) * 100 : 0,
    doneLow: done.reduce((s, l) => s + l.low, 0),
    doneHigh: done.reduce((s, l) => s + l.high, 0),
  };
}

export type Estimate = ReturnType<typeof estimate>;

export const mid = (l: { low: number; high: number }) => (l.low + l.high) / 2;

/** The next twelve months: what each step saves, from the month it can realistically be finished. */
export function year(e: Estimate) {
  return Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const on = e.levers.filter((l) => l.status === "done" || month >= PHASE_START[l.phase]);
    const low = on.reduce((s, l) => s + l.low, 0);
    const high = on.reduce((s, l) => s + l.high, 0);
    return { month, low, high, saved: (low + high) / 2, bill: e.bill - (low + high) / 2 };
  });
}

/** $1,234 / $12.3k / $40k / $1.2M */
export function money(n: number) {
  const v = Math.round(n);
  const short = (x: number, places: number) => x.toFixed(places).replace(/\.0$/, "");
  if (v >= 999_500) return `$${short(v / 1_000_000, v >= 10_000_000 ? 0 : 1)}M`;
  if (v >= 10_000) return `$${short(v / 1000, v >= 100_000 ? 0 : 1)}k`;
  return `$${v.toLocaleString("en-US")}`;
}

export const range = (lo: number, hi: number) => (money(lo) === money(hi) ? money(lo) : `${money(lo)}–${money(hi)}`);

function gb(n: number) {
  return `${Math.round(n).toLocaleString("en-US")} GB`;
}
function count(n: number, noun: string) {
  const v = Math.round(n);
  return `${v.toLocaleString("en-US")} ${noun}${v === 1 ? "" : "s"}`;
}

/** Made-up bills to try the tool with, shaped like common kinds of company. */
export const EXAMPLES: { id: string; label: string; lines: Lines; setup: Setup; counts: Counts }[] = [
  {
    id: "saas",
    label: "SaaS on containers",
    lines: {
      ...emptyLines(),
      ec2: 1900,
      fargate: 2300,
      lambda: 150,
      db: 2400,
      ebs: 700,
      s3: 600,
      nat: 650,
      network: 600,
      logs: 450,
      other: 250,
    },
    setup: { nonProd: 25, flex: 20, steady: 60 },
    counts: {},
  },
  {
    id: "k8s",
    label: "Kubernetes platform",
    lines: {
      ...emptyLines(),
      ec2: 19500,
      lambda: 300,
      db: 8200,
      ebs: 3600,
      s3: 2200,
      nat: 2100,
      network: 2600,
      logs: 1800,
      other: 1700,
    },
    setup: { nonProd: 30, flex: 30, steady: 50 },
    counts: { eksExtended: 1 },
  },
  {
    id: "serverless",
    label: "Serverless startup",
    lines: { ...emptyLines(), lambda: 620, db: 480, s3: 240, nat: 130, network: 90, logs: 310, other: 330 },
    setup: { nonProd: 15, flex: 0, steady: 40 },
    counts: {},
  },
];
