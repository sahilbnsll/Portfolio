/**
 * The AWS savings estimator (/aws-savings): a rough range, not a quote. Each lever is one of the
 * things Sahil used to cut AWS spend (rightsizing, Savings Plans, Spot, storage clean-up, VPC
 * endpoints in place of NAT, tagging and removing orphaned resources). The ranges are deliberately
 * conservative and are shown on the page next to the result, so nothing here is hidden.
 */

export type SavingsInput = {
  /** monthly AWS bill, USD */
  bill: number;
  /** share of the bill, 0–100 */
  computePct: number;
  storagePct: number;
  /** GB a month of S3 / DynamoDB traffic that goes out through a NAT gateway */
  natGb: number;
  /** what is already in place, so it is not counted twice */
  done: Partial<Record<LeverId, boolean>>;
};

export type LeverId = "rightsizing" | "commitments" | "spot" | "storage" | "endpoints" | "cleanup";

export type Lever = {
  id: LeverId;
  label: string;
  /** what the lever is, in one line */
  what: string;
  /** the assumption behind the range, shown on the page */
  assumption: string;
  low: number;
  high: number;
};

/** NAT gateway data processing, USD per GB (us-east-1 list price). Gateway endpoints for S3 and DynamoDB are free. */
export const NAT_PER_GB = 0.045;

export const LEVERS: Omit<Lever, "low" | "high">[] = [
  {
    id: "rightsizing",
    label: "Rightsizing",
    what: "Instances, containers and databases sized to what they actually use.",
    assumption: "10–20% of compute spend.",
  },
  {
    id: "commitments",
    label: "Savings Plans",
    what: "A one-year commitment on the compute that runs all the time anyway.",
    assumption: "60–80% of compute is steady; that part gets 20–30% off.",
  },
  {
    id: "spot",
    label: "Spot capacity",
    what: "Stateless and batch work on Spot (EC2, EKS nodes, Fargate Spot).",
    assumption: "20–30% of the remaining compute moves to Spot at 60–70% off.",
  },
  {
    id: "storage",
    label: "Storage clean-up",
    what: "gp2 volumes to gp3, old snapshots deleted, cold S3 data tiered.",
    assumption: "10–20% of storage spend (gp3 alone is 20% cheaper than gp2).",
  },
  {
    id: "endpoints",
    label: "VPC endpoints",
    what: "S3 and DynamoDB traffic through free gateway endpoints instead of a NAT gateway.",
    assumption: `$${NAT_PER_GB} per GB of NAT processing removed (us-east-1 price).`,
  },
  {
    id: "cleanup",
    label: "Tagging and orphans",
    what: "Every resource tagged to an owner; what nobody owns gets deleted.",
    assumption: "3–8% of the whole bill.",
  },
];

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : 0));

/**
 * The estimate: each lever's monthly saving as a low–high range, and the total. Compute levers are
 * applied one after another (rightsize first, then commit to what is left, then move part of the
 * rest to Spot), so they never add up to more than the compute spend.
 */
export function estimate(input: SavingsInput) {
  const bill = clamp(input.bill, 0, 100_000_000);
  const computePct = clamp(input.computePct, 0, 100);
  const storagePct = clamp(input.storagePct, 0, 100 - computePct);
  const compute = (bill * computePct) / 100;
  const storage = (bill * storagePct) / 100;
  const done = input.done ?? {};

  const range = (fn: (k: 0 | 1) => number) => [fn(0), fn(1)] as const;
  // [low, high] factors
  const rightsize = done.rightsizing ? [0, 0] : [0.1, 0.2];
  const commit = done.commitments ? [0, 0] : [0.6 * 0.2, 0.8 * 0.3];
  const spot = done.spot ? [0, 0] : [0.2 * 0.6, 0.3 * 0.7];

  const afterRightsize = range((k) => compute * (1 - rightsize[k]));
  const afterCommit = range((k) => afterRightsize[k] * (1 - commit[k]));
  const values: Record<LeverId, readonly [number, number]> = {
    rightsizing: range((k) => compute * rightsize[k]),
    commitments: range((k) => afterRightsize[k] * commit[k]),
    spot: range((k) => afterCommit[k] * spot[k]),
    storage: done.storage ? [0, 0] : range((k) => storage * [0.1, 0.2][k]),
    endpoints: done.endpoints ? [0, 0] : range(() => Math.min(clamp(input.natGb, 0, 10_000_000) * NAT_PER_GB, bill)),
    cleanup: done.cleanup ? [0, 0] : range((k) => bill * [0.03, 0.08][k]),
  };

  const levers: Lever[] = LEVERS.map((l) => ({ ...l, low: values[l.id][0], high: values[l.id][1] }));
  const low = Math.min(bill, levers.reduce((s, l) => s + l.low, 0));
  const high = Math.min(bill, levers.reduce((s, l) => s + l.high, 0));
  return {
    levers,
    low,
    high,
    lowPct: bill ? (low / bill) * 100 : 0,
    highPct: bill ? (high / bill) * 100 : 0,
  };
}

/** $1,234 / $12.3k / $1.2M */
export function money(n: number) {
  const v = Math.round(n);
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1)}M`;
  if (v >= 10_000) return `$${(v / 1000).toFixed(v >= 100_000 ? 0 : 1)}k`;
  return `$${v.toLocaleString("en-US")}`;
}
