import { describe, expect, it } from "vitest";
import { ALERT_MS, available, clock, MAX_MINUTES, MOVES, newGame, now, play, score, shareText, understand, type Game } from "./oncall";

const run = (...cmds: string[]): Game => cmds.reduce((g, c) => play(g, c).game, newGame());
const text = (g: Game, cmd: string) => play(g, cmd).lines.map((l) => ("text" in l ? l.text : `${l.name} ${l.desc}`)).join("\n");

describe("on call", () => {
  it("starts in the middle of the real spike", () => {
    const n = now(newGame());
    expect(n.latency).toBeGreaterThan(850);
    expect(n.latency).toBeLessThan(950);
    expect(n.connections).toBeGreaterThan(490);
    expect(clock(0)).toBe("14:00");
    expect(clock(75)).toBe("15:15");
  });

  it("gives the top rank to looking first, fixing the cause and telling people", () => {
    const g = run("alerts", "post update", "db connections", "db queries", "explain", "deploy pgbouncer", "fix query", "create index", "resolve");
    expect(g.end).toBe("resolved");
    expect(now(g).latency).toBeLessThan(200);
    expect(score(g).grade).toBe("S");
  });

  it("won't close while the alert is still firing", () => {
    const t = play(newGame(), "resolve");
    expect(t.ok).toBe(false);
    expect(t.game.end).toBeNull();
  });

  it("makes scaling worse, a restart brief, and a failover an outage", () => {
    const calm = run("wait", "wait");
    expect(now(run("scale api 12", "wait")).latency).toBeGreaterThan(now(calm).latency + 80);
    const restarted = run("restart api", "wait");
    expect(now(restarted).latency).toBeLessThan(ALERT_MS);
    expect(now(play(play(restarted, "wait").game, "wait").game).latency).toBeGreaterThan(ALERT_MS);
    expect(Math.max(...run("failover db").samples.map((s) => s.latency))).toBeGreaterThan(2000);
  });

  it("caps a fix that never touches the query", () => {
    const g = run("alerts", "post update", "db connections", "logs api", "deploy pgbouncer", "wait", "resolve");
    expect(g.end).toBe("resolved");
    expect(["B", "C"]).toContain(score(g).grade);
  });

  it("doesn't give the answer away", () => {
    expect(available(newGame()).map((m) => m.id)).not.toContain("query");
    expect(play(newGame(), "fix query").ok).toBe(false);
    expect(available(run("db queries")).map((m) => m.id)).toContain("query");
  });

  it("hands over at the end of the shift", () => {
    let g = newGame();
    for (let i = 0; i < 40; i++) g = play(g, "wait").game;
    expect(g.end).toBe("handed-over");
    expect(g.minute).toBe(MAX_MINUTES);
    expect(score(g).grade).toBe("D");
    expect(play(g, "wait").ok).toBe(false);
  });

  it("understands what people really type", () => {
    const pairs: [string, string][] = [
      ["kubectl logs -f deploy/api", "logs-api"],
      ["logs workers", "logs-worker"],
      ["kubectl top pods", "pods"],
      ["pg_stat_activity", "db"],
      ["slow queries", "slow"],
      ["kubectl rollout undo deploy/api", "rollback"],
      ["kubectl rollout restart deploy/api", "restart"],
      ["restart db", "failover"],
      ["increase max connections", "raise"],
      ["add connection pooling", "pool"],
      ["CREATE INDEX on tenant_config;", "index"],
      ["status update", "tell"],
    ];
    for (const [typed, id] of pairs) expect([typed, understand(typed)]).toEqual([typed, id]);
    expect(understand("sudo make me a sandwich")).toBeNull();
    for (const m of MOVES) expect(understand(m.cmd)).toBe(m.id);
  });

  it("is the same every time, and stays within real limits", () => {
    const a = run("alerts", "restart api", "scale api 12", "wait");
    expect(a).toEqual(run("alerts", "restart api", "scale api 12", "wait"));
    for (const s of a.samples) {
      expect(s.connections).toBeLessThanOrEqual(500);
      expect(s.backlog).toBeGreaterThanOrEqual(0);
    }
    expect(text(newGame(), "db connections")).toContain("of 500");
  });

  it("shares a result without spoilers", () => {
    const t = shareText(run("db queries", "fix query", "wait", "wait", "resolve"), "https://x.test/on-call");
    expect(t).toMatch(/Rank [SABCD]/);
    expect(t.toLowerCase()).not.toMatch(/query|join|pgbouncer|index/);
  });
});
