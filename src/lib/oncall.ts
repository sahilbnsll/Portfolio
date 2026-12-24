import { blank, fail, heading, ok, out, row, tip } from "@/lib/terminal/lines";
import type { TLine } from "@/lib/terminal/types";

/*
 * "You're on call" (/on-call): incident report #001 as a game. Pure: it takes a state and a typed
 * line and returns the next state and what to print, so every rule is unit-tested in Node.
 *
 * What is real, from the report (src/lib/terminal/content.ts): the symptoms, 120 ms → 900 ms, 500
 * connections, the N+1 query, PgBouncer at 50, the index, the 500 ms alert and the ~45 minutes. The
 * log lines, minute costs and the effect of wrong moves are written for the game; the page says so.
 *
 * Time passes per action, never by the wall clock: nobody is rushed by their reading speed.
 */

export const ALERT_MS = 500;
export const CALM_MS = 120;
export const REAL_MINUTES = 45;
export const MAX_MINUTES = 90;
const START = 14 * 60; // 14:00
const POOLED = 50;
const LIMIT = 500;

export type Sample = { t: number; latency: number; connections: number; backlog: number };
type Fix = "query" | "pool" | "index";
type Seen = "alerts" | "api" | "worker" | "db" | "slow" | "explain" | "pods" | "deploys";
export type Step = { t: number; id: string; label: string; kind: "look" | "act" | "tell" };

export type Game = {
  minute: number;
  samples: Sample[];
  seen: Seen[];
  fixes: Fix[];
  steps: Step[];
  paused: boolean;
  scaled: boolean;
  raised: boolean;
  /** the effect of a restart or failover lasts until this minute */
  restartUntil: number;
  failoverUntil: number;
  toldAt: number | null;
  end: "resolved" | "handed-over" | null;
};

export type Move = {
  id: string;
  /** what the button says, and what a player can type */
  cmd: string;
  label: string;
  kind: Step["kind"];
  minutes: number;
};

export const MOVES: Move[] = [
  { id: "alerts", cmd: "alerts", label: "Read the alert", kind: "look", minutes: 1 },
  { id: "logs-api", cmd: "logs api", label: "API logs", kind: "look", minutes: 2 },
  { id: "logs-worker", cmd: "logs worker", label: "Worker logs", kind: "look", minutes: 2 },
  { id: "pods", cmd: "kubectl get pods", label: "Check the pods", kind: "look", minutes: 1 },
  { id: "deploys", cmd: "deploys", label: "Recent deploys", kind: "look", minutes: 1 },
  { id: "db", cmd: "db connections", label: "Database connections", kind: "look", minutes: 2 },
  { id: "slow", cmd: "db queries", label: "Busiest queries", kind: "look", minutes: 2 },
  { id: "explain", cmd: "explain", label: "Explain the query", kind: "look", minutes: 1 },
  { id: "restart", cmd: "restart api", label: "Restart the API", kind: "act", minutes: 3 },
  { id: "scale", cmd: "scale api 12", label: "Double the API pods", kind: "act", minutes: 3 },
  { id: "rollback", cmd: "rollback", label: "Roll back the last deploy", kind: "act", minutes: 4 },
  { id: "raise", cmd: "raise max_connections", label: "Raise the connection limit", kind: "act", minutes: 6 },
  { id: "failover", cmd: "failover db", label: "Fail over the database", kind: "act", minutes: 5 },
  { id: "pause", cmd: "pause uploads", label: "Pause merchant uploads", kind: "act", minutes: 2 },
  { id: "resume", cmd: "resume uploads", label: "Resume merchant uploads", kind: "act", minutes: 1 },
  { id: "pool", cmd: "deploy pgbouncer", label: "Put PgBouncer in front", kind: "act", minutes: 8 },
  { id: "query", cmd: "fix query", label: "Rewrite the lookup as one JOIN", kind: "act", minutes: 10 },
  { id: "index", cmd: "create index", label: "Add the missing index", kind: "act", minutes: 3 },
  { id: "tell", cmd: "post update", label: "Post a status update", kind: "tell", minutes: 1 },
  { id: "wait", cmd: "wait", label: "Watch the graphs", kind: "tell", minutes: 3 },
  { id: "resolve", cmd: "resolve", label: "Call it resolved", kind: "tell", minutes: 0 },
];
const move = (id: string) => MOVES.find((m) => m.id === id)!;

/** Things people really type in an incident, and the move each one means. */
const SAID: [RegExp, string][] = [
  [/^(alerts?|pager|page|prometheus|cat alert.*)$/, "alerts"],
  [/^(kubectl )?logs?( -f)?( deploy\/| deployment\/| )(the )?api\b/, "logs-api"],
  [/^(kubectl )?logs?( -f)?( deploy\/| deployment\/| )(the )?(sftp-)?workers?\b/, "logs-worker"],
  [/^(kubectl )?(get|top|describe) (pods?|nodes?|deploy(ments?)?)\b|^(pods|top|htop)$/, "pods"],
  [/^(deploys?|deployments?|releases?|git log|helm history|kubectl rollout history)\b/, "deploys"],
  [/^(db|database|rds|psql|pg)? ?(connections?|activity|pg_stat_activity|status)$/, "db"],
  [/^(db|database|rds|psql|pg)? ?(quer(y|ies)|slow( quer(y|ies))?|pg_stat_statements|top quer(y|ies))$/, "slow"],
  [/^explain\b/, "explain"],
  [/^(kubectl rollout )?restart\b|^kubectl delete pods?\b/, "restart"],
  [/^(kubectl )?scale\b|^add pods?\b/, "scale"],
  [/^(rollback|roll back|revert|helm rollback|kubectl rollout undo)\b/, "rollback"],
  [/^(raise|increase|set|bump)\b.*connections?\b/, "raise"],
  [/^(fail ?over|reboot|restart db|restart rds)\b/, "failover"],
  [/^(pause|stop|throttle|shed)\b/, "pause"],
  [/^(resume|unpause|start) ?(the )?(merchant )?(uploads?|sftp|ingest(ion)?)?$/, "resume"],
  [/pgbouncer|pool(er|ing)?\b/, "pool"],
  [/^(fix|rewrite|join|patch)\b/, "query"],
  [/^(create|add)\b.*index\b/, "index"],
  [/^(post|send|status|tell|say|update)\b/, "tell"],
  [/^(wait|sleep|watch)\b/, "wait"],
  [/^(resolve|resolved|close|done|ack resolved)\b/, "resolve"],
];

export function understand(line: string): string | null {
  const s = line.trim().toLowerCase().replace(/\s+/g, " ").replace(/;$/, "");
  const exact = MOVES.find((m) => m.cmd === s || m.id === s);
  if (exact) return exact.id;
  // "restart db" must not be read as "restart the API"
  if (/^(restart|reboot)\b.*\b(db|rds|database|postgres)\b/.test(s)) return "failover";
  return SAID.find(([re]) => re.test(s))?.[1] ?? null;
}

const has = (g: Game, f: Fix) => g.fixes.includes(f);
const saw = (g: Game, s: Seen) => g.seen.includes(s);

/** Moves worth a button now. A fix for something not found yet isn't offered: it would give it away. */
export function available(g: Game): Move[] {
  if (g.end) return [];
  return MOVES.filter((m) => {
    if (m.id === "explain") return saw(g, "slow") && !saw(g, "explain");
    if (m.id === "query") return saw(g, "slow") && !has(g, "query");
    if (m.id === "index") return saw(g, "explain") && !has(g, "index");
    if (m.id === "pool") return !has(g, "pool");
    if (m.id === "pause") return !g.paused;
    if (m.id === "resume") return g.paused;
    if (m.id === "scale") return !g.scaled;
    if (m.id === "raise") return !g.raised;
    return true;
  });
}

/** Where the numbers are heading, given what has been done. */
function target(g: Game, t: number): { latency: number; connections: number } {
  if (t < g.failoverUntil) return { latency: 2400, connections: 0 };
  let pressure = 1;
  if (has(g, "query")) pressure *= 0.14;
  else if (has(g, "index")) pressure *= 0.62;
  if (has(g, "pool")) pressure *= 0.32;
  if (g.paused) pressure *= 0.36;
  if (g.scaled && !has(g, "pool")) pressure *= has(g, "query") ? 1.1 : 1.35;
  if (g.raised && !has(g, "pool")) pressure *= 0.92;
  if (t < g.restartUntil) pressure *= 0.25;
  if (has(g, "query") && has(g, "pool")) pressure = 0;

  const limit = g.raised ? 800 : LIMIT;
  let wanted = 640;
  if (has(g, "query")) wanted *= 0.3;
  if (g.paused) wanted *= 0.4;
  if (t < g.restartUntil) wanted *= 0.35;
  if (g.scaled) wanted += 220;
  return { latency: CALM_MS + 780 * pressure, connections: has(g, "pool") ? POOLED : Math.min(limit, wanted) };
}

/** A small, repeatable wobble so the lines look measured; the same game always draws the same graph. */
const wobble = (t: number, k: number) => Math.sin(t * 2.3 + k) * 0.6 + Math.sin(t * 5.1 + k * 2) * 0.4;

function pass(g: Game, minutes: number): Game {
  const samples = [...g.samples];
  let minute = g.minute;
  for (let i = 0; i < minutes && minute < MAX_MINUTES; i++) {
    minute++;
    const last = samples[samples.length - 1];
    const to = target(g, minute);
    // a database that is down or back is felt at once; everything else settles over a few minutes
    const pull = to.latency > 2000 || last.latency > 2000 ? 0.9 : 0.5;
    const latency = last.latency + (to.latency - last.latency) * pull;
    const connections = last.connections + (to.connections - last.connections) * 0.7;
    const change = g.paused ? 45 : latency > ALERT_MS ? 38 : latency > 250 ? -40 : -140;
    samples.push({
      t: minute,
      latency: Math.max(CALM_MS - 6, latency + wobble(minute, 1) * Math.min(26, latency * 0.03)),
      connections: Math.max(0, connections + (has(g, "pool") ? 0 : wobble(minute, 4) * 3)),
      backlog: Math.max(0, last.backlog + change),
    });
  }
  // the wobble must not push the pool over the server's own limit
  const limit = g.raised ? 800 : LIMIT;
  for (const s of samples) s.connections = Math.min(limit, s.connections);
  return { ...g, minute, samples };
}

export function newGame(): Game {
  const samples: Sample[] = [];
  for (let t = -20; t <= 0; t++) {
    const k = Math.min(1, Math.max(0, (t + 13) / 10));
    const ease = k * k * (3 - 2 * k);
    samples.push({
      t,
      latency: CALM_MS + 780 * ease + wobble(t, 1) * (4 + 14 * ease),
      connections: Math.min(LIMIT, 170 + 330 * ease + wobble(t, 4) * 4),
      backlog: Math.max(0, Math.round(420 * Math.max(0, (t + 8) / 8))),
    });
  }
  return {
    minute: 0,
    samples,
    seen: [],
    fixes: [],
    steps: [],
    paused: false,
    scaled: false,
    raised: false,
    restartUntil: 0,
    failoverUntil: 0,
    toldAt: null,
    end: null,
  };
}

export const now = (g: Game) => g.samples[g.samples.length - 1];
export const clock = (minute: number) => {
  const m = START + minute;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(((m % 60) + 60) % 60).padStart(2, "0")}`;
};
const ms = (n: number) => `${Math.round(n)} ms`;

export const INTRO: TLine[] = [
  out("PagerDuty: you are primary on call", "muted"),
  out("[P1] api p99 latency > 500ms for 5m", "error"),
  blank(),
  out("Merchants are onboarding and uploading catalogs. The API has slowed to a crawl."),
  tip("Look before you touch. `help` lists what you can type; time only passes when you act."),
];

export function helpLines(g: Game): TLine[] {
  const group = (kind: Step["kind"], title: string) => [
    heading(title),
    ...available(g)
      .filter((m) => m.kind === kind)
      .map((m) => row(m.cmd, `${m.label} (${m.minutes} min)`, "key")),
  ];
  return [...group("look", "Look"), ...group("act", "Change something"), ...group("tell", "Tell and decide")];
}

function report(id: string, before: Game, g: Game): TLine[] {
  const n = now(g);
  const pooled = has(before, "pool");
  switch (id) {
    case "alerts":
      return [
        out("FIRING  ApiLatencyHigh   severity=P1", "error"),
        row("expr", `p99 latency > ${ALERT_MS} ms`, "key"),
        row("value", ms(n.latency), "key"),
        row("since", "13:52, during peak merchant onboarding", "key"),
        out("FIRING  SftpBacklogGrowing   severity=P2", "warn"),
        out("No alert on CPU, memory or error rate.", "muted"),
      ];
    case "logs-api":
      return pooled && has(before, "query")
        ? [out("GET /v1/tenants/lookup 200 118ms"), out("POST /v1/files 201 131ms"), out("Nothing is waiting.", "muted")]
        : [
            out("GET /v1/tenants/lookup 200 874ms"),
            out("GET /v1/tenants/lookup 200 903ms"),
            out(pooled ? "POST /v1/files 201 341ms" : "WARN timed out waiting for a database connection (30s)", pooled ? undefined : "warn"),
            out("GET /v1/tenants/lookup 200 911ms"),
            out("The slow requests are all tenant lookups.", "muted"),
          ];
    case "logs-worker":
      return pooled
        ? [out("processed catalog.csv: 38 lookups, 0 waits"), out("Workers are moving again.", "muted")]
        : [
            out("received catalog.csv (merchant 212)"),
            out("WARN waiting for a database connection… 11s", "warn"),
            out("received catalog.csv (merchant 387)"),
            out("WARN waiting for a database connection… 14s", "warn"),
            out("The workers aren't busy. They're queueing for something.", "muted"),
          ];
    case "pods":
      return [
        out("NAME            READY   STATUS    RESTARTS   CPU"),
        out(`api-7c9f-x2k    1/1     Running   0          23%`),
        out(`api-7c9f-p8d    1/1     Running   0          21%`),
        out(`worker-5b4-q7   1/1     Running   0          9%`),
        out(before.scaled ? "12 API pods, all healthy, all waiting." : "6 API pods, all healthy, none of them working hard.", "muted"),
      ];
    case "deploys":
      return [out("api      v2.31   3 days ago   healthy"), out("worker   v1.18   5 days ago   healthy"), out("Nothing shipped today.", "muted")];
    case "db":
      return pooled
        ? [row("connections", `${POOLED} of ${LIMIT}, pooled`, "key"), row("waiting", "0", "key")]
        : [
            row("connections", `${Math.round(n.connections)} of ${before.raised ? 800 : LIMIT}`, "key"),
            row("running", "41", "key"),
            row("idle", String(Math.max(0, Math.round(n.connections) - 41)), "key"),
            row("cpu", "38%", "key"),
            out("One connection per merchant, opened and held. The database isn't out of power, it's out of seats.", "muted"),
          ];
    case "slow":
      return [
        out("calls/min   mean    query"),
        out(
          has(before, "query")
            ? "   512      2.1ms   SELECT … FROM tenants JOIN tenant_config …"
            : "48,200      6.4ms   SELECT value FROM tenant_config WHERE tenant_id=$1 AND config_key=$2",
          has(before, "query") ? undefined : "warn",
        ),
        out("   340      3.0ms   INSERT INTO files …"),
        ...(has(before, "query") ? [] : [out("Each call is quick. There are a hundred of them per upload, one for every config field.", "muted")]),
      ];
    case "explain":
      return has(before, "index")
        ? [out("Index Scan using tenant_config_tenant_key  (rows=1)")]
        : [
            out("Seq Scan on tenant_config  (rows=50214)", "warn"),
            out("  Filter: (tenant_id = $1 AND config_key = $2)"),
            out("No index covers those two columns together.", "muted"),
          ];
    case "restart":
      return [
        out("deployment/api restarted"),
        out("Every held connection dropped, so it looks better. The merchants are already reconnecting.", "warn"),
      ];
    case "scale":
      return pooled
        ? [out("deployment/api scaled to 12"), out("The pool absorbs them. It didn't need them either.", "muted")]
        : [out("deployment/api scaled to 12"), out("Twice the pods, all asking the same full database for a seat.", "error")];
    case "rollback":
      return [out("api rolled back to v2.30"), out("No change. The query has been there for months; today's load found it.", "warn")];
    case "raise":
      return [out("max_connections = 800, instance rebooted"), out("More seats, same queue. Each one also costs the database memory.", "warn")];
    case "failover":
      return [
        out("failover complete: writer is now the standby"),
        out("Everything was down for those minutes, and the new writer has the same queries and the same limit.", "error"),
      ];
    case "pause":
      return [
        out("SFTP uploads paused"),
        out("The API can breathe. Merchants' files are piling up at the door, so this buys time and nothing else.", "warn"),
      ];
    case "resume":
      return [out("SFTP uploads resumed")];
    case "pool":
      return [
        out(`pgbouncer ready: transaction pooling, max ${POOLED}`, "success"),
        out(`${Math.round(before.samples[before.samples.length - 1].connections)} held connections became ${POOLED} shared ones.`),
      ];
    case "query":
      return [out("tenant lookup v2.32 deployed: one JOIN per upload", "success"), out("A hundred round trips became one.")];
    case "index":
      return [out("CREATE INDEX CONCURRENTLY … ON tenant_config (tenant_id, config_key)", "success")];
    case "tell":
      return [
        out(
          before.toldAt === null
            ? "Posted: “API is slow for merchants uploading files. We're on it; next update in 15 minutes.”"
            : "Posted: “Still working on it.”",
          "success",
        ),
      ];
    case "wait":
      return [out(`p99 ${ms(n.latency)} · ${Math.round(n.connections)} connections · ${Math.round(n.backlog)} files waiting`)];
    default:
      return [];
  }
}

export type Turn = { game: Game; lines: TLine[]; ok: boolean };

const SEES: Record<string, Seen> = {
  alerts: "alerts",
  "logs-api": "api",
  "logs-worker": "worker",
  pods: "pods",
  deploys: "deploys",
  db: "db",
  slow: "slow",
  explain: "explain",
};

/** One typed line or pressed button. */
export function play(g: Game, line: string): Turn {
  const say = (r: { lines: TLine[]; ok: boolean }, game = g): Turn => ({ game, lines: r.lines, ok: r.ok });
  const text = line.trim();
  if (!text) return say(ok());
  if (g.end) return say(fail("The incident is closed. Play again to take another shift."));
  if (/^(help|\?|man|ls)$/i.test(text)) return say(ok(helpLines(g)));
  const id = understand(text);
  if (!id) return say(fail([out(`command not found: ${text.slice(0, 60)}`, "error"), tip("Type `help`, or press one of the buttons.")]));

  const m = move(id);
  if (id === "explain" && !saw(g, "slow")) return say(fail("Explain which query? Find the busy one first."));
  if (id === "query" && !saw(g, "slow")) return say(fail("Fix which query? You haven't looked at the database's queries yet."));
  if (id === "index" && !saw(g, "slow")) return say(fail("An index on what? You haven't looked at the database's queries yet."));
  if (id === "resume" && !g.paused) return say(fail("Uploads are already running."));
  if ((id === "query" || id === "index" || id === "pool") && has(g, id)) return say(fail("That's already in place."));
  if ((id === "pause" && g.paused) || (id === "scale" && g.scaled) || (id === "raise" && g.raised)) return say(fail("You've already done that."));

  if (id === "resolve") {
    const n = now(g);
    if (n.latency > ALERT_MS) return say(fail(`p99 is still ${ms(n.latency)}. The alert would page you again in a minute.`));
    const end: Game = { ...g, end: "resolved", steps: [...g.steps, { t: g.minute, id, label: m.label, kind: m.kind }] };
    return say(ok([out(`Incident resolved after ${g.minute} minutes.`, "success")]), end);
  }

  let next: Game = { ...g, steps: [...g.steps, { t: g.minute, id, label: m.label, kind: m.kind }] };
  if (SEES[id] && !saw(g, SEES[id])) next.seen = [...g.seen, SEES[id]];
  if (id === "tell" && g.toldAt === null) next.toldAt = g.minute;

  // Work takes its minutes first, under the old conditions; then it lands. A failover is the
  // exception: the outage is the work.
  if (id === "failover") next = pass({ ...next, failoverUntil: g.minute + m.minutes }, m.minutes);
  else next = pass(next, m.minutes);
  if (id === "query" || id === "pool" || id === "index") next = { ...next, fixes: [...next.fixes, id] };
  if (id === "pause") next = { ...next, paused: true };
  if (id === "resume") next = { ...next, paused: false };
  if (id === "scale") next = { ...next, scaled: true };
  if (id === "raise") next = { ...next, raised: true };
  if (id === "restart") next = { ...next, restartUntil: next.minute + 5 };

  const lines = report(id, g, next);
  if (next.minute >= MAX_MINUTES) {
    next = { ...next, end: "handed-over" };
    lines.push(blank(), out("90 minutes in. The next engineer takes over the page.", "error"));
  } else if (now(g).latency > ALERT_MS && now(next).latency <= ALERT_MS) {
    lines.push(out(`p99 is under ${ALERT_MS} ms. The alert has cleared.`, "success"));
  }
  return say(ok(lines), next);
}

export type Grade = "S" | "A" | "B" | "C" | "D";
export type Score = {
  total: number;
  grade: Grade;
  verdict: string;
  parts: { label: string; got: number; of: number; why: string }[];
};

const HARM: Record<string, number> = { scale: 8, failover: 10, restart: 4, rollback: 4, raise: 5 };

export function score(g: Game): Score {
  const closed = g.end === "resolved";
  const speed = closed ? Math.round(30 * Math.min(1, Math.max(0, (MAX_MINUTES - g.minute) / (MAX_MINUTES - 35)))) : 0;
  const cause = (has(g, "query") ? 20 : 0) + (has(g, "pool") ? 15 : 0) + (has(g, "index") ? 5 : 0);
  const harms = g.steps.filter((s) => HARM[s.id]);
  // doing nothing isn't careful: the marks for care need a look at the evidence first
  const firstAct = g.steps.findIndex((s) => s.kind === "act");
  const looked = g.steps.slice(0, firstAct < 0 ? undefined : firstAct).filter((s) => s.kind === "look").length;
  const care = looked === 0 ? 0 : Math.max(0, 20 - harms.reduce((n, s) => n + HARM[s.id], 0) - (looked === 1 ? 5 : 0) - (g.paused ? 5 : 0));
  const told = g.toldAt === null ? 0 : g.toldAt <= 10 ? 10 : 5;
  const total = speed + cause + care + told;

  let grade: Grade = total >= 90 ? "S" : total >= 75 ? "A" : total >= 55 ? "B" : total >= 35 ? "C" : "D";
  // Clearing the alert without touching the cause can't rank above B, however fast it was.
  if (!has(g, "query") && (grade === "S" || grade === "A")) grade = "B";
  if (!closed) grade = "D";

  const verdict = !closed
    ? "You ran out of shift before the alert cleared."
    : has(g, "query") && has(g, "pool")
      ? "You fixed the cause and the thing that made it an outage. It stays fixed."
      : has(g, "query")
        ? "You found the cause. Without a pool, the next big onboarding day can still fill every connection."
        : has(g, "pool")
          ? "The pool holds, but every upload still asks a hundred questions. It will be back, slower."
          : g.paused
            ? "It's quiet because nobody can upload. It pages again when they can."
            : "The graph recovered. The cause is still there, waiting for the next busy hour.";
  return {
    total,
    grade,
    verdict,
    parts: [
      { label: "Speed", got: speed, of: 30, why: closed ? `${g.minute} minutes. It took me about ${REAL_MINUTES}.` : "Not resolved in the shift." },
      {
        label: "Root cause",
        got: cause,
        of: 40,
        why: `${has(g, "query") ? "Query fixed" : "Query still there"}, ${has(g, "pool") ? "pooled" : "no pool"}, ${has(g, "index") ? "indexed" : "no index"}.`,
      },
      {
        label: "Care",
        got: care,
        of: 20,
        why:
          looked === 0
            ? "You changed production before looking."
            : harms.length
              ? `${harms.length === 1 ? "One move" : `${harms.length} moves`} made it worse or did nothing.`
              : g.paused
                ? "Uploads are still paused."
                : "Looked first, and nothing you did made it worse.",
      },
      {
        label: "Telling people",
        got: told,
        of: 10,
        why: g.toldAt === null ? "Nobody was told." : g.toldAt <= 10 ? "An update in the first ten minutes." : "An update, but late.",
      },
    ],
  };
}

/** What "Copy my result" puts on the clipboard. Spoils nothing. */
export function shareText(g: Game, url: string): string {
  const s = score(g);
  const squares = g.steps.map((x) => (x.kind === "look" ? "🔎" : HARM[x.id] ? "🟥" : x.kind === "act" ? "🟧" : x.id === "tell" ? "📣" : "")).join("");
  return `I was on call for Sahil's P1.\nRank ${s.grade} (${s.total}/100), ${g.end === "resolved" ? `resolved in ${g.minute} min` : "handed over"}\n${squares}\n${url}`;
}
