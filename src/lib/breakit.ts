/*
 * "Break the system": a small model of the merchant platform that visitors can break. Pure and
 * deterministic: `step` moves it five simulated seconds on. It is simplified on purpose; what it
 * keeps true is the order things fail in and which safety net catches which failure.
 */

export const TICK_S = 5;
/** Requests per second on a normal day, and what one pod can take. */
export const BASE_RPS = 600;
export const POD_RPS = 100;
export const FLOOD = 5;
export const MIN_PODS = 12;
export const MAX_PODS = 48;
/** Connections each pod opens straight to the database, and how many it accepts. */
export const POD_CONNECTIONS = 10;
export const MAX_CONNECTIONS = 400;
export const POOL_CONNECTIONS = 60;
/** Seconds: a pod starting on a new node, the balancer noticing a dead zone, the standby taking over. */
const POD_START = 40;
const HEALTH_CHECK = 10;
const FAILOVER = 75;
/** Share of requests that write (order uploads); these can wait in the queue. */
const WRITES = 0.4;
/** What a broken version does to the requests it gets. */
const BAD_ERRORS = 0.35;
const CANARY = 0.1;
/** 99.99% of a 30-day month leaves this many seconds of downtime. */
export const BUDGET_S = 30 * 24 * 3600 * 0.0001;

export type Zone = "a" | "b";
export type NetId = "autoscale" | "standby" | "pooler" | "canary" | "queue";
export const NETS: { id: NetId; name: string; about: string }[] = [
  { id: "autoscale", name: "Autoscaling", about: "Adds pods when traffic climbs" },
  { id: "standby", name: "Database standby", about: "A copy in the other zone, ready to take over" },
  { id: "pooler", name: "Connection pooler", about: "Many pods share a few database connections" },
  { id: "canary", name: "Canary deploys", about: "A new version gets 10% of traffic first" },
  { id: "queue", name: "Queue for uploads", about: "Orders wait in line instead of failing" },
];

export type Deploy = {
  version: "bad" | "good";
  at: number;
  phase: "build" | "canary" | "rollout" | "live" | "stopped";
  share: number;
  /** it went through a canary */ canaried?: boolean;
  /** where it was when it was stopped */ stoppedIn?: "build" | "canary" | "rollout" | "live";
};
export type Point = { t: number; errors: number; ms: number };
export type LogLine = { t: number; text: string; bad?: boolean };
export type Sim = {
  t: number;
  zones: Record<Zone, boolean>;
  flood: boolean;
  nets: Record<NetId, boolean>;
  /** pods taking traffic, per zone */
  pods: Record<Zone, number>;
  /** pods still starting: how many, where, and when they're ready */
  starting: { zone: Zone; n: number; ready: number }[];
  /** pods the balancer still sends traffic to although their zone is gone */
  ghosts: { n: number; until: number } | null;
  db: { zone: Zone; up: boolean; back: number | null };
  waiting: number;
  deploy: Deploy | null;
  now: { rps: number; errors: number; ms: number; connections: number; dbFull: boolean };
  /** seconds of full outage this adds up to */
  lost: number;
  history: Point[];
  log: LogLine[];
};

const other = (z: Zone): Zone => (z === "a" ? "b" : "a");
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function start(nets: Partial<Record<NetId, boolean>> = {}): Sim {
  return {
    t: 0,
    zones: { a: true, b: true },
    flood: false,
    nets: { autoscale: true, standby: true, pooler: true, canary: true, queue: true, ...nets },
    pods: { a: MIN_PODS / 2, b: MIN_PODS / 2 },
    starting: [],
    ghosts: null,
    db: { zone: "a", up: true, back: null },
    waiting: 0,
    deploy: null,
    now: { rps: BASE_RPS, errors: 0, ms: 90, connections: POOL_CONNECTIONS, dbFull: false },
    lost: 0,
    history: [{ t: 0, errors: 0, ms: 90 }],
    log: [{ t: 0, text: "All quiet. Two zones, twelve pods, one database." }],
  };
}

const say = (s: Sim, text: string, bad = false): Sim => ({ ...s, log: [...s.log, { t: s.t, text, ...(bad ? { bad } : {}) }].slice(-40) });

/* ---------- what a visitor can do ---------- */

export function setZone(s: Sim, zone: Zone, up: boolean): Sim {
  if (s.zones[zone] === up) return s;
  const name = `Zone ${zone.toUpperCase()}`;
  let n: Sim = { ...s, zones: { ...s.zones, [zone]: up } };
  if (up) {
    n = say(n, `${name} is back. New pods can start there again.`);
    if (!n.db.up && n.db.back === null && n.db.zone === zone)
      n = say({ ...n, db: { ...n.db, back: n.t + 30 } }, "The database restarts and checks its files.");
    return n;
  }
  const dead = s.pods[zone];
  n = {
    ...n,
    pods: { ...n.pods, [zone]: 0 },
    starting: n.starting.filter((p) => p.zone !== zone),
    ghosts: dead ? { n: dead, until: n.t + HEALTH_CHECK } : n.ghosts,
  };
  n = say(n, `${name} goes dark${dead ? `, and ${dead} pods with it` : ""}.`, true);
  if (n.db.zone === zone && n.db.up) {
    const covered = n.nets.standby && n.zones[other(zone)];
    n = { ...n, db: { ...n.db, up: false, back: covered ? n.t + FAILOVER : null } };
    n = say(n, covered ? "The database was in there. Its standby starts taking over." : "The database was in there, and there is no copy.", true);
  } else if (!n.db.up && n.db.back !== null) n = { ...n, db: { ...n.db, back: null } };
  return n;
}

export function setFlood(s: Sim, flood: boolean): Sim {
  if (s.flood === flood) return s;
  return say({ ...s, flood }, flood ? `Traffic jumps to ${FLOOD} times normal.` : "Traffic drops back to normal.", flood);
}

export function setNet(s: Sim, id: NetId, on: boolean): Sim {
  const net = NETS.find((x) => x.id === id)!;
  return say({ ...s, nets: { ...s.nets, [id]: on } }, `${net.name}: ${on ? "on" : "off"}.`);
}

export function ship(s: Sim, version: Deploy["version"]): Sim {
  return say(
    { ...s, deploy: { version, at: s.t, phase: "build", share: 0 } },
    version === "bad" ? "A new version is on its way. It has a bug." : "The fixed version is on its way.",
  );
}

export function rollBack(s: Sim): Sim {
  if (!s.deploy || s.deploy.phase === "stopped") return s;
  return say({ ...s, deploy: { ...s.deploy, phase: "stopped", stoppedIn: s.deploy.phase, share: 0 } }, "Rolled back to the last good version.");
}

/* ---------- five seconds later ---------- */

function stepDeploy(s: Sim): Sim {
  const d = s.deploy;
  if (!d || d.phase === "stopped" || d.phase === "live") return s;
  const age = s.t - d.at;
  if (d.phase === "build") {
    if (age < 15) return s;
    return s.nets.canary
      ? say({ ...s, deploy: { ...d, phase: "canary", canaried: true, share: CANARY } }, "The canary takes 10% of traffic.")
      : say({ ...s, deploy: { ...d, phase: "rollout", share: 0.25 } }, "No canary: it goes out to everyone.");
  }
  if (d.phase === "canary") {
    if (age < 35) return s;
    if (d.version === "bad")
      return say({ ...s, deploy: { ...d, phase: "stopped", stoppedIn: "canary", share: 0 } }, "The canary fails its checks. Rolled back by itself.");
    return say({ ...s, deploy: { ...d, phase: "rollout", share: 0.4 } }, "The canary is healthy. Rolling out.");
  }
  const share = Math.min(1, d.share + 0.25);
  if (share < 1) return { ...s, deploy: { ...d, share } };
  return say(
    { ...s, deploy: { ...d, share, phase: "live" } },
    d.version === "bad" ? "The broken version is everywhere. Someone has to roll it back." : "The new version is live.",
    d.version === "bad",
  );
}

function stepPods(s: Sim, rps: number): Sim {
  let n = s;
  const ready = n.starting.filter((p) => p.ready <= n.t && n.zones[p.zone]);
  if (ready.length) {
    const pods = { ...n.pods };
    for (const p of ready) pods[p.zone] += p.n;
    n = say(
      { ...n, pods, starting: n.starting.filter((p) => !ready.includes(p)) },
      `${ready.reduce((t, p) => t + p.n, 0)} new pods are taking traffic.`,
    );
  }
  if (n.ghosts && n.ghosts.until <= n.t) n = say({ ...n, ghosts: null }, "The load balancer stops sending traffic to the dead zone.");
  const live = (["a", "b"] as const).filter((z) => n.zones[z]);
  if (!live.length) return n;
  const running = n.pods.a + n.pods.b;
  const coming = n.starting.reduce((t, p) => t + p.n, 0);
  const want = n.nets.autoscale ? clamp(Math.ceil(rps / (POD_RPS * 0.7)), MIN_PODS, MAX_PODS) : MIN_PODS;
  const have = running + coming;
  // looks every 15 seconds, and at most doubles each time
  if (want > have && n.t % 15 === 0) {
    const add = Math.min(want - have, Math.max(4, have));
    const each = live
      .map((zone, i) => ({ zone, n: Math.floor(add / live.length) + (i < add % live.length ? 1 : 0), ready: n.t + POD_START }))
      .filter((p) => p.n);
    n = say({ ...n, starting: [...n.starting, ...each] }, `Starting ${add} more pods.`);
  } else if (!coming && want < running && n.t % 60 === 0) {
    const cut = Math.min(running - want, Math.ceil(running / 4));
    const pods = { ...n.pods };
    for (let i = 0; i < cut; i++) pods[pods.a >= pods.b ? "a" : "b"]--;
    n = say({ ...n, pods }, `${cut} pods aren't needed any more.`);
  }
  return n;
}

export function step(before: Sim): Sim {
  let s: Sim = { ...before, t: before.t + TICK_S };
  const rps = Math.round(BASE_RPS * (s.flood ? FLOOD : 1) * (1 + 0.04 * Math.sin(s.t / 20)));
  if (!s.db.up && s.db.back !== null && s.db.back <= s.t) {
    const zone = s.zones[s.db.zone] ? s.db.zone : other(s.db.zone);
    s = say(
      { ...s, db: { zone, up: true, back: null } },
      zone === before.db.zone ? "The database is back." : `The standby in zone ${zone.toUpperCase()} is the database now.`,
    );
  }
  s = stepDeploy(s);
  s = stepPods(s, rps);

  const pods = s.pods.a + s.pods.b;
  const capacity = pods * POD_RPS;
  // share of requests that reach a living pod with room for them
  const dead = s.ghosts ? s.ghosts.n / (s.ghosts.n + pods) : 0;
  const reached = pods ? (1 - dead) * Math.min(1, capacity / rps) : 0;
  const asked = s.nets.pooler ? POOL_CONNECTIONS : pods * POD_CONNECTIONS;
  const dbFull = s.db.up && asked > MAX_CONNECTIONS;
  // once connections run out, retries push healthy requests out too
  const dbWorks = !s.db.up ? 0 : dbFull ? Math.max(0.2, 1 - 3 * (asked / MAX_CONNECTIONS - 1)) : 1;
  const buggy = s.deploy ? s.deploy.share * (s.deploy.version === "bad" ? BAD_ERRORS : 0) : 0;
  const reads = (1 - WRITES) * dbWorks;
  const writes = WRITES * (s.nets.queue ? 1 : dbWorks);
  const ok = reached * (1 - buggy) * (reads + writes);
  const errors = clamp(1 - ok, 0, 1);

  let waiting = s.waiting;
  if (s.nets.queue && dbWorks < 1) waiting += Math.round(rps * reached * WRITES * (1 - dbWorks) * TICK_S);
  else waiting = Math.max(0, waiting - 900 * TICK_S);
  if (s.waiting > 0 && waiting === 0) s = say(s, "Every waiting order has been processed. None were lost.");

  const load = pods ? Math.min(0.96, rps / capacity) : 0.96;
  const ms = Math.round(errors > 0.98 ? 5000 : (45 / (1 - load)) * (dbWorks < 1 ? 3 : 1));
  if (dbFull && !before.now.dbFull) s = say(s, `The database is out of connections: ${asked} asked for, ${MAX_CONNECTIONS} allowed.`, true);
  if (errors < 0.005 && before.now.errors >= 0.005) s = say(s, "Healthy again.");
  return {
    ...s,
    waiting,
    lost: s.lost + errors * TICK_S,
    now: { rps, errors, ms, connections: Math.min(asked, MAX_CONNECTIONS), dbFull },
    history: [...s.history, { t: s.t, errors, ms }].slice(-72),
  };
}

/** Healthy, and nothing on its way: the clock can stop until the next thing happens. */
export const settled = (s: Sim) =>
  s.now.errors < 0.005 &&
  !s.starting.length &&
  !s.ghosts &&
  s.db.up &&
  !s.waiting &&
  (!s.deploy || s.deploy.phase === "live" || s.deploy.phase === "stopped") &&
  !s.flood &&
  s.pods.a + s.pods.b === MIN_PODS;
