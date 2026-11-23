// Every route under the same phone lab conditions as measure-home.mjs (375x812, 4x CPU, ~1.6 Mbps),
// one run each, to compare pages side by side. Usage:
//   node scripts/measure-routes.mjs [base] [route ...]     (default: one of each kind of page)
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3001";
const routes = process.argv.slice(3).length
  ? process.argv.slice(3)
  : ["/", "/projects", "/projects/lumacv", "/projects/iac-migration", "/blog", "/blog/from-clickops-to-terraform", "/resume", "/contact", "/privacy"];

const browser = await chromium.launch();
const rows = [];
for (const route of routes) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const kb = {};
  const types = new Map();
  cdp.on("Network.responseReceived", (e) => types.set(e.requestId, e.type));
  cdp.on("Network.loadingFinished", (e) => {
    const t = types.get(e.requestId) ?? "?";
    kb[t] = (kb[t] ?? 0) + e.encodedDataLength / 1024;
  });
  await page.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, long: [] };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.long.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true });
  });
  await page.goto(base + route, { waitUntil: "load", timeout: 120_000 });
  await page.waitForTimeout(8000);
  const m = await page.evaluate(() => {
    const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
    const load = performance.getEntriesByType("navigation")[0]?.loadEventEnd ?? 0;
    const block = (l) => l.reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
    return {
      fcp: Math.round(fcp),
      lcp: Math.round(window.__m.lcp),
      load: Math.round(load),
      cls: +window.__m.cls.toFixed(3),
      tbtLoad: Math.round(block(window.__m.long.filter(([s]) => s >= fcp && s < load))),
      tbt8s: Math.round(block(window.__m.long.filter(([s]) => s >= fcp))),
      dom: document.getElementsByTagName("*").length,
    };
  });
  rows.push({ route, ...m, js: Math.round(kb.Script ?? 0), css: Math.round(kb.Stylesheet ?? 0), fetch: Math.round(kb.Fetch ?? 0), img: Math.round(kb.Image ?? 0), html: Math.round(kb.Document ?? 0) });
  await context.close();
}
await browser.close();
console.table(rows);
