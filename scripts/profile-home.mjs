// Where the main thread goes before the load event, under the same phone conditions as
// measure-home.mjs. Prints the long tasks and the scripts/functions with the most self time.
// Usage: node scripts/profile-home.mjs [url]
import { chromium } from "@playwright/test";

const url = process.argv[2] ?? "http://localhost:3001/";
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
await cdp.send("Network.enable");
await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
await page.addInitScript(() => {
  window.__long = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true });
});
await cdp.send("Performance.enable");
await cdp.send("Profiler.enable");
await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
await cdp.send("Profiler.start");
await page.goto(url, { waitUntil: "load", timeout: 120_000 });
const { profile } = await cdp.send("Profiler.stop");
const perf = Object.fromEntries((await cdp.send("Performance.getMetrics").catch(() => ({ metrics: [] }))).metrics.map((m) => [m.name, m.value]));
console.log("style/layout:", JSON.stringify({ recalcStyle_ms: Math.round((perf.RecalcStyleDuration ?? 0) * 1000), recalcStyles: perf.RecalcStyleCount, layout_ms: Math.round((perf.LayoutDuration ?? 0) * 1000), layouts: perf.LayoutCount, script_ms: Math.round((perf.ScriptDuration ?? 0) * 1000), nodes: perf.Nodes }));
const info = await page.evaluate(() => ({ dom: document.getElementsByTagName("*").length, long: window.__long, load: Math.round(performance.getEntriesByType("navigation")[0].loadEventEnd), fcp: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0) }));
await browser.close();

console.log("fcp", info.fcp, "load", info.load, "elements", info.dom);
console.log("long tasks [start, ms]:", JSON.stringify(info.long));

// Self time per node, from sample deltas.
const self = new Map();
profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0)));
const byFn = new Map();
const byUrl = new Map();
for (const n of profile.nodes) {
  const t = (self.get(n.id) ?? 0) / 1000;
  if (!t) continue;
  const f = n.callFrame;
  const file = (f.url || "(native)").replace(/^.*\/_next\/static\//, "").slice(-60);
  const key = `${f.functionName || "(anon)"} @ ${file}:${f.lineNumber}:${f.columnNumber}`;
  byFn.set(key, (byFn.get(key) ?? 0) + t);
  byUrl.set(file, (byUrl.get(file) ?? 0) + t);
}
const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0).padStart(6)} ms  ${k}`).join("\n");
console.log("\nself time by script:\n" + top(byUrl, 14));
console.log("\nself time by function:\n" + top(byFn, 25));
