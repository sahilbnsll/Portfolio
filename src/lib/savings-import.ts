import { emptyLines, HOURS, LINES, PRICE, REGIONS, type Counts, type Facts, type LineId, type Lines, type RegionId } from "./savings";

/**
 * Reads a real AWS bill for the savings estimator, in the browser. Two formats:
 *  - JSON from `aws ce get-cost-and-usage` (see `importCommand`), the better one: grouped by service
 *    and usage type, it also shows gp2 volumes, idle IPs, Graviton, Spot and extended support fees;
 *  - a Cost Explorer CSV grouped by service, whichever way round its rows and columns are.
 * Credits, refunds and tax are left out: they hide what the infrastructure costs.
 */

export type Imported = {
  lines: Lines;
  counts: Counts;
  facts: Facts;
  /** "November 2026", or "Average of 3 months" */
  period: string;
  /** true when usage types were in the file, so counts and facts are real */
  detailed: boolean;
  notes: string[];
  /** where most of the money goes, when the bill says and this tool has its prices */
  region?: RegionId;
};
export type ImportResult = { ok: true; bill: Imported } | { ok: false; error: string };

/** Usage types start with a short name for the region; N. Virginia often has none. */
const PREFIX: Record<string, RegionId> = { USE1: "us-east-1", EU: "eu-west-1", APS3: "ap-south-1" };
const REGION_CODE = /^((?:US[EW]|EU[CNSW]?|AP[NSE]+|CAN|CA[NW]|SA[E]|ME[CS]|AF[S]|IL[C]|MX[C]|UG[EW])\d?)-/;
function regionOf(rows: Iterable<Row>): { region?: RegionId; code?: string } {
  const sums = new Map<string, number>();
  for (const r of rows) {
    // only things that run somewhere: S3 requests and global services would muddle it
    if (r.cost <= 0 || !/BoxUsage|SpotUsage|InstanceUsage|NodeUsage|EBS:|Fargate|NatGateway|Lambda-GB/.test(r.usage)) continue;
    const code = r.usage.match(REGION_CODE)?.[1] ?? "USE1";
    sums.set(code, (sums.get(code) ?? 0) + r.cost);
  }
  const code = [...sums].sort((a, b) => b[1] - a[1])[0]?.[0];
  return code ? { region: PREFIX[code], code } : {};
}

type Row = { month: string; service: string; usage: string; cost: number; qty?: number };

/** Which line of the bill a cost belongs to. Null leaves it out (tax). */
export function classify(service: string, usage = ""): Partial<Record<LineId, number>> | null {
  const s = service
    .toLowerCase()
    .replace(/\(\$\)$/, "")
    .trim();
  const all: (id: LineId) => Partial<Record<LineId, number>> = (id) => ({ [id]: 1 });
  if (s === "tax") return null;
  if (/savings plans?\b/.test(s) || /HeavyUsage/.test(usage)) return all("committed");

  const ec2 = !s || /elastic compute cloud|^ec2/.test(s);
  if (usage) {
    if (/Fargate/.test(usage)) return all("fargate");
    if (/NatGateway-/.test(usage)) return all("nat");
    if (/PublicIPv4|ElasticIP|LoadBalancerUsage|LCUUsage|VpcEndpoint|TransitGateway/.test(usage)) return all("network");
    if (/DataTransfer/.test(usage) && !/cloudfront/.test(s)) return all("network");
    if (/EBS:/.test(usage)) return all("ebs");
    if (ec2 && /BoxUsage|SpotUsage|DedicatedUsage|CPUCredits|EBSOptimized/.test(usage)) return all("ec2");
    if (/^ec2 ?- ?other/.test(s)) return all("network");
  }
  // Cost Explorer puts volumes, NAT gateways and transfer between zones into one line
  if (/^ec2 ?- ?other/.test(s)) return { ebs: 0.5, nat: 0.25, network: 0.25 };
  if (/load balanc|^ec2-elb|virtual private cloud|^vpc|data transfer|transit gateway/.test(s)) return all("network");
  if (s && ec2) return all("ec2");
  if (
    /relational database|\brds\b|aurora|elasticache|opensearch|elasticsearch|redshift|documentdb|neptune|memorydb/.test(
      s,
    )
  )
    return all("db");
  if (/lambda/.test(s)) return all("lambda");
  if (/fargate/.test(s) || (/elastic container service|\becs\b/.test(s) && !/kubernetes/.test(s)))
    return all("fargate");
  if (/simple storage service|^s3\b/.test(s)) return all("s3");
  if (/cloudwatch/.test(s)) return all("logs");
  return all("other");
}

/** Is this instance type on Graviton already, or on hardware that can't move to it (GPUs, Macs)? */
export function staysPut(usage: string) {
  const m = usage.match(/:(?:db\.|cache\.)?([a-z]+)(\d+)([a-z0-9-]*)\./);
  if (!m) return false;
  const [, family, , suffix] = m;
  return /g/.test(suffix) || /^(a|p|g|gr|trn|inf|dl|f|vt|mac)$/.test(family);
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const monthName = (m: string) => {
  const [y, mo] = m.split("-");
  return MONTHS[Number(mo) - 1] ? `${MONTHS[Number(mo) - 1]} ${y}` : "Your bill";
};
const plain = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

function build(rows: Row[], now: Date): ImportResult {
  let months = [...new Set(rows.map((r) => r.month))].sort();
  const notes: string[] = [];
  // a month that isn't over yet would drag the average down
  const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  if (months.includes(current)) {
    if (months.length > 1) {
      months = months.filter((m) => m !== current);
      notes.push(`${monthName(current)} isn't over, so it was left out.`);
    } else notes.push(`${monthName(current)} isn't over, so this is only part of a month's bill.`);
  }
  const used = rows.filter((r) => months.includes(r.month));
  const n = Math.max(1, months.length);

  const lines = emptyLines();
  let credits = 0;
  let split = false;
  const qty = { gp2: 0, gp2Cost: 0, idleHours: 0, eksHours: 0, eksCost: 0, rdsExtended: 0 };
  const compute = { ec2: [0, 0], fargate: [0, 0], db: [0, 0] }; // [all, already on Graviton or can't move]
  let spot = 0;
  // Savings Plans cancel out the usage they cover with a negative row, so add each group up first
  const groups = new Map<string, Row>();
  for (const r of used) {
    const k = `${r.service}\u0000${r.usage}`;
    const g = groups.get(k);
    if (g) {
      g.cost += r.cost;
      if (r.qty !== undefined) g.qty = (g.qty ?? 0) + r.qty;
    } else groups.set(k, { ...r });
  }
  const home = regionOf(groups.values());
  const local = REGIONS[home.region ?? "us-east-1"];
  if (home.code && !home.region) notes.push("Most of this bill is in a region this tool has no prices for, so pick the closest one below.");
  for (const r of groups.values()) {
    const where = classify(r.service, r.usage);
    if (!where) continue;
    if (r.cost < 0) {
      credits -= r.cost;
      continue;
    }
    const cost = r.cost / n;
    if (Object.keys(where).length > 1) split = true;
    for (const [id, share] of Object.entries(where) as [LineId, number][]) lines[id] += cost * share;

    const u = r.usage;
    const q = r.qty === undefined ? undefined : r.qty / n;
    if (!u) continue;
    if (/EBS:VolumeUsage\.gp2$/.test(u)) qty.gp2 += q ?? cost / local.gp2;
    if (/PublicIPv4:IdleAddress/.test(u)) qty.idleHours += q ?? cost / PRICE.ipv4Hour;
    if (/AmazonEKS-Hours:extendedSupport/i.test(u)) qty.eksHours += q ?? cost / PRICE.eksExtendedHour;
    else if (/ExtendedSupport/.test(u) && where.db) qty.rdsExtended += cost;
    if (where.ec2 && /BoxUsage|SpotUsage|DedicatedUsage/.test(u)) {
      compute.ec2[0] += cost;
      if (staysPut(u)) compute.ec2[1] += cost;
      if (/SpotUsage/.test(u)) spot += cost;
    }
    if (where.fargate) {
      compute.fargate[0] += cost;
      if (/ARM/.test(u)) compute.fargate[1] += cost;
    }
    if (where.db && /:(db|cache)\./.test(u)) {
      compute.db[0] += cost;
      if (staysPut(u)) compute.db[1] += cost;
    }
  }

  const total = LINES.reduce((s, l) => s + lines[l.id], 0);
  if (total <= 0)
    return {
      ok: false,
      error:
        "There are no costs in this file. If credits cover the whole bill, use the command: it leaves credits out.",
    };

  for (const l of LINES) lines[l.id] = Math.round(lines[l.id]);
  const detailed = used.some((r) => r.usage) && used.some((r) => r.service);
  if (credits > 1) notes.push(`${plain(credits / n)} a month of credits and refunds was left out.`);
  if (split)
    notes.push(
      "Cost Explorer mixes volumes, NAT gateways and transfer into “EC2-Other”. It was split 50/25/25: correct those lines if you know better, or use the command for the real split.",
    );

  const share = ([all, part]: number[]) => (all > 0 ? part / all : undefined);
  const arm: Facts["arm"] = {};
  for (const k of ["ec2", "fargate", "db"] as const) {
    const v = share(compute[k]);
    if (v !== undefined) arm[k] = v;
  }
  return {
    ok: true,
    bill: {
      lines,
      counts: detailed
        ? {
            gp2Gb: Math.round(qty.gp2),
            idleIps: Math.round(qty.idleHours / HOURS),
            eksExtended: Math.round(qty.eksHours / HOURS),
          }
        : {},
      facts: detailed
        ? { rdsExtendedUsd: Math.round(qty.rdsExtended), arm, spot: compute.ec2[0] > 0 ? spot / compute.ec2[0] : 0 }
        : {},
      period: months.length > 1 ? `Average of ${months.length} months` : monthName(months[0] ?? ""),
      detailed,
      notes,
      region: home.region,
    },
  };
}

type CeMetric = { Amount?: string };
type CeResult = {
  TimePeriod?: { Start?: string };
  Groups?: { Keys?: string[]; Metrics?: Record<string, CeMetric> }[];
};

function fromJson(text: string, now: Date): ImportResult {
  let data: { ResultsByTime?: CeResult[]; NextPageToken?: string; GroupDefinitions?: { Key?: string }[] };
  try {
    data = JSON.parse(text);
  } catch {
    return {
      ok: false,
      error:
        "This looks like JSON, but it's cut off or broken. Paste the whole output, from the first { to the last }.",
    };
  }
  const results = Array.isArray(data?.ResultsByTime) ? data.ResultsByTime : null;
  if (!results)
    return {
      ok: false,
      error: "This JSON isn't from Cost Explorer. Run the command on this page and paste what it prints.",
    };
  const rows: Row[] = [];
  const order = (data.GroupDefinitions ?? []).map((g) => g.Key);
  const usageFirst = order[0] === "USAGE_TYPE";
  if (order.length && !order.includes("SERVICE") && !usageFirst)
    return {
      ok: false,
      error:
        "This is grouped by something other than service. Run the command on this page, which groups it by service and usage type.",
    };
  for (const r of results) {
    for (const g of r.Groups ?? []) {
      const [a = "", b = ""] = g.Keys ?? [];
      const m = g.Metrics ?? {};
      const cost = Number(
        (m.UnblendedCost ?? m.NetUnblendedCost ?? m.AmortizedCost ?? m.BlendedCost ?? m.NetAmortizedCost)?.Amount,
      );
      if (!Number.isFinite(cost)) continue;
      const q = m.UsageQuantity ? Number(m.UsageQuantity.Amount) : undefined;
      rows.push({
        month: (r.TimePeriod?.Start ?? "").slice(0, 7),
        service: usageFirst ? b : a,
        usage: usageFirst ? a : b,
        cost,
        qty: q !== undefined && Number.isFinite(q) ? q : undefined,
      });
    }
  }
  if (!rows.length)
    return {
      ok: false,
      error: "This has a total but no breakdown by service. Use the command on this page: it asks for one.",
    };
  const res = build(rows, now);
  if (res.ok && data.NextPageToken)
    res.bill.notes.unshift("AWS cut this output off at its page limit, so some small items are missing.");
  return res;
}

/** RFC 4180 CSV, with commas, semicolons or tabs. */
export function parseCsv(text: string): string[][] {
  const first = text.slice(0, text.indexOf("\n") < 0 ? undefined : text.indexOf("\n"));
  const sep = ["\t", ";", ","].map((c) => [c, first.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell.trim());
      cell = "";
    } else if (c === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else if (c !== "\r") cell += c;
  }
  if (cell || row.length) rows.push([...row, cell.trim()]);
  return rows.filter((r) => r.some(Boolean));
}

const amount = (s: string | undefined) => {
  const t = (s ?? "").replace(/[$,\s]/g, "");
  return t && /^-?\d*\.?\d+(e-?\d+)?$/i.test(t) ? Number(t) : NaN;
};
const isDate = (s: string | undefined) => /^\d{4}-\d{2}(-\d{2})?/.test(s ?? "");
const isTotal = (s: string) => /^(service |usage type )?total( costs?)?\b/i.test(s.replace(/\(\$\)$/, ""));

function fromCsv(text: string, now: Date): ImportResult {
  const t = parseCsv(text);
  const bad = {
    ok: false as const,
    error:
      "No services and costs were found in this. It should be the CSV that Cost Explorer downloads when the report is grouped by Service, or the output of the command.",
  };
  if (t.length < 2) return bad;
  const head = t[0];
  const byUsage = /usage ?type/i.test(head[0] ?? "");
  const rows: Row[] = [];
  const add = (name: string, month: string, cost: number) => {
    const label = name.replace(/\s*\(\$\)$/, "").trim();
    if (!label || isTotal(label) || !Number.isFinite(cost)) return;
    rows.push({ month, service: byUsage ? "" : label, usage: byUsage ? label : "", cost });
  };
  if (t.some((r) => isDate(r[0]))) {
    // Cost Explorer's own download: a column per service, a row per month (or day)
    for (const r of t.slice(1))
      if (isDate(r[0])) head.forEach((h, i) => i > 0 && add(h, r[0].slice(0, 7), amount(r[i])));
  } else if (head.some((h, i) => i > 0 && isDate(h))) {
    // the same the other way round
    for (const r of t.slice(1)) head.forEach((h, i) => isDate(h) && add(r[0], h.slice(0, 7), amount(r[i])));
  } else {
    // a plain list: a name, then a cost
    for (const r of t) {
      const i = r.findIndex((c, j) => j > 0 && Number.isFinite(amount(c)));
      if (i > 0) add(r[0], "", amount(r[i]));
    }
  }
  // a CSV by day and a daily total in cents both work; a file about something else has no service in it
  const known = rows.filter((r) => {
    const w = classify(r.service, r.usage);
    return w && !w.other;
  });
  if (!known.length) return bad;
  return build(rows, now);
}

export const MAX_IMPORT_BYTES = 8_000_000;

export function parseBill(text: string, now = new Date()): ImportResult {
  const t = text.replace(/^\uFEFF/, "").trim();
  if (!t) return { ok: false, error: "There's nothing in it. Paste the command's output or a Cost Explorer CSV." };
  return /^[{[]/.test(t) ? fromJson(t, now) : fromCsv(t, now);
}

/** The AWS CLI command for last month's bill, by service and usage type, without credits, refunds or tax. */
export function importCommand(now: Date) {
  const iso = (y: number, m: number) => new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const start = iso(now.getFullYear(), now.getMonth() - 1);
  const end = iso(now.getFullYear(), now.getMonth());
  return [
    `aws ce get-cost-and-usage --time-period Start=${start},End=${end} \\`,
    "  --granularity MONTHLY --metrics UnblendedCost UsageQuantity \\",
    "  --group-by Type=DIMENSION,Key=SERVICE Type=DIMENSION,Key=USAGE_TYPE \\",
    `  --filter '{"Not":{"Dimensions":{"Key":"RECORD_TYPE","Values":["Credit","Refund","Tax"]}}}' \\`,
    "  --output json > bill.json",
  ].join("\n");
}
