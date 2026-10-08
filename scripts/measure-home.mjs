// Lab performance check for a running production build (`npm run build && npx next start -p 3001`).
// Lighthouse-like mobile conditions: 375×812 viewport, 4× CPU slowdown, ~1.6 Mbps / 150 ms RTT.
// Usage: node scripts/measure-home.mjs [url] [runs] [--budget]
//   Prints the median of each metric. With --budget, compares against perf-budget.json and
//   exits 1 when a budget is exceeded (npm run perf:budget).
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const checkBudget = process.argv.includes("--budget");
const url = args[0] ?? "http://localhost:3001/";
const runs = Number(args[1] ?? 5);

async function measure() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  const bytes = { js: 0, css: 0, img: 0, font: 0, other: 0, total: 0 };
  let requests = 0;
  let tiles = 0;
  const types = new Map();
  cdp.on("Network.responseReceived", (e) => types.set(e.requestId, e.type));
  cdp.on("Network.loadingFinished", (e) => {
    requests++;
    const t = types.get(e.requestId);
    const k = t === "Script" ? "js" : t === "Stylesheet" ? "css" : t === "Image" ? "img" : t === "Font" ? "font" : "other";
    bytes[k] += e.encodedDataLength;
    bytes.total += e.encodedDataLength;
  });
  page.on("request", (r) => { if (/openfreemap|\.pbf|tiles/.test(r.url())) tiles++; });

  await page.addInitScript(() => {
    window.__m = { lcp: 0, lcpEl: "", cls: 0, long: [] };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__m.lcp = e.startTime; window.__m.lcpEl = e.element ? e.element.tagName + "." + String(e.element.className).slice(0, 40) : e.url; } }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.long.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true });
  });

  await page.goto(url, { waitUntil: "load", timeout: 120_000 });
  await page.waitForTimeout(8000);
  const m = await page.evaluate(() => {
    const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
    const blocking = (list) => list.reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
    // Load-time blocking: long tasks between first paint and the load event (what a visitor
    // feels while the page loads). The 8 s window also contains idle-time work on purpose
    // deferred past load (the live map), so it is reported separately and varies run to run.
    const loadEnd = performance.getEntriesByType("navigation")[0]?.loadEventEnd ?? Infinity;
    const tbtLoad = blocking(window.__m.long.filter(([s]) => s >= fcp && s < loadEnd));
    const tbt = blocking(window.__m.long.filter(([s]) => s >= fcp));
    const webgl = document.querySelectorAll("canvas.maplibregl-canvas").length;
    return { fcp, lcp: window.__m.lcp, lcpEl: window.__m.lcpEl, cls: window.__m.cls, tbt, tbtLoad, webgl };
  });
  await browser.close();
  return { ...m, requests, tiles, kb: Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k, Math.round(v / 1024)])) };
}

const results = [];
for (let i = 0; i < runs; i++) results.push(await measure());
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const pick = (f) => median(results.map(f));
const summary = {
  url, runs,
  fcp_ms: Math.round(pick((r) => r.fcp)),
  lcp_ms: Math.round(pick((r) => r.lcp)),
  lcp_element: results.map((r) => r.lcpEl),
  tbt_to_load_ms: Math.round(pick((r) => r.tbtLoad)),
  tbt_8s_window_ms: Math.round(pick((r) => r.tbt)),
  cls: Number(pick((r) => r.cls).toFixed(3)),
  requests: pick((r) => r.requests),
  map_tile_requests_in_8s: pick((r) => r.tiles),
  live_map_canvases_after_8s: pick((r) => r.webgl),
  transfer_kb: { js: pick((r) => r.kb.js), css: pick((r) => r.kb.css), img: pick((r) => r.kb.img), font: pick((r) => r.kb.font), total: pick((r) => r.kb.total) },
};
console.log(JSON.stringify(summary, null, 2));

if (checkBudget) {
  const budget = JSON.parse(readFileSync(new URL("../perf-budget.json", import.meta.url), "utf8"));
  const actual = { lcp_ms: summary.lcp_ms, tbt_to_load_ms: summary.tbt_to_load_ms, cls: summary.cls, js_kb: summary.transfer_kb.js, css_kb: summary.transfer_kb.css };
  const over = Object.entries(budget.max).filter(([k, max]) => actual[k] > max).map(([k, max]) => `${k}: ${actual[k]} > ${max}`);
  if (over.length) {
    console.error("Over budget:\n  " + over.join("\n  "));
    process.exit(1);
  }
  console.log("Within budget.");
}
