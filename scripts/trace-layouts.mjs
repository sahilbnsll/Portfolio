// Every layout and style recalc before the load event under phone conditions, with the script that
// forced it (if any). Usage: node scripts/trace-layouts.mjs [url]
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

const events = [];
cdp.on("Tracing.dataCollected", (e) => events.push(...e.value));
const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
await cdp.send("Tracing.start", { traceConfig: { includedCategories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.stack", "blink.user_timing"] }, transferMode: "ReportEvents" });
await page.goto(url, { waitUntil: "load", timeout: 120_000 });
await page.waitForTimeout(500);
await cdp.send("Tracing.end");
await done;
await browser.close();

const nav = events.find((e) => e.name === "navigationStart" || e.name === "TracingStartedInBrowser");
const t0 = nav?.ts ?? events[0].ts;
const loadEv = events.find((e) => e.name === "MarkLoad" || e.name === "loadEventEnd");
const rows = events
  .filter((e) => (e.name === "Layout" || e.name === "UpdateLayoutTree") && e.ph === "X" && e.dur > 8000)
  .sort((a, b) => a.ts - b.ts)
  .map((e) => {
    const st = e.args?.beginData?.stackTrace ?? e.args?.data?.stackTrace ?? [];
    const where = st.slice(0, 3).map((f) => `${f.functionName || "anon"}@${(f.url || "").replace(/^.*\/_next\/static\/chunks\//, "")}:${f.columnNumber}`).join(" < ");
    const nodes = e.args?.beginData?.dirtyObjects ?? e.args?.elementCount ?? "";
    return `${String(Math.round((e.ts - t0) / 1000)).padStart(6)}ms  ${e.name.padEnd(16)} ${String(Math.round(e.dur / 1000)).padStart(5)}ms  ${nodes}  ${where || "(rendering)"}`;
  });
console.log("load at", loadEv ? Math.round((loadEv.ts - t0) / 1000) : "?", "ms");
console.log(rows.join("\n"));
