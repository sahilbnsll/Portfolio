// Desktop feel of the home page: how long the loading curtain stays up, how busy the main thread
// is, and how smoothly the intro and page scroll. Usage: node scripts/measure-desktop.mjs [url]
// Runs Chromium at 1440x900 with software WebGL (SwiftShader), with an optional CPU slowdown (CPU=4
// env). Without a GPU the WebGL scenes are far slower than on a real machine, so read frame rates
// and blocking time here as relative (before vs after), not as what visitors see.
import { chromium } from "@playwright/test";

const url = process.argv[2] ?? "http://localhost:3001/";
const cpu = Number(process.env.CPU ?? 1);
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-renderer-backgrounding", "--disable-background-timer-throttling"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
await cdp.send("Network.enable");
await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 40, downloadThroughput: (25 * 1024 * 1024) / 8, uploadThroughput: (5 * 1024 * 1024) / 8 });
if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });

// GL=off: WebGL off (the plain page), to measure the page's own cost without the emulated GPU.
if (process.env.GL === "off") await page.addInitScript(() => localStorage.setItem("gl", "off"));
if (process.env.INTRO === "off") await page.addInitScript(() => localStorage.setItem("mb-intro", "off"));
await page.addInitScript(() => {
  window.__m = { long: [], marks: {} };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true });
  const mark = (k) => (window.__m.marks[k] ??= Math.round(performance.now()));
  new MutationObserver(() => {
    const c = document.documentElement.classList;
    if (c.contains("mb-3d")) mark("laptop3d");
    if (c.contains("mb-css")) mark("laptopCss");
    const l = document.querySelector(".mb-loader");
    if (l?.dataset.state === "out") mark("curtainLift");
  }).observe(document, { attributes: true, subtree: true, childList: true, attributeFilter: ["class", "data-state"] });
  addEventListener("load", () => mark("load"));
});

const bytes = {};
const types = new Map();
cdp.on("Network.responseReceived", (e) => types.set(e.requestId, [e.type, e.response.url]));
cdp.on("Network.loadingFinished", (e) => {
  const [t, u] = types.get(e.requestId) ?? ["?", ""];
  const k = /\.glb/.test(u) ? "model" : t;
  bytes[k] = (bytes[k] ?? 0) + e.encodedDataLength;
});

await page.goto(url, { waitUntil: "commit" });
await page.waitForFunction(() => !document.querySelector(".mb-loader") || window.__m.marks.curtainLift, null, { timeout: 60_000 });
await page.waitForTimeout(1500);

// Scroll smoothly through the intro and down the page, counting frames.
const fps = await page.evaluate(async () => {
  const frames = [];
  let last = performance.now();
  let run = true;
  const tick = (t) => { frames.push(t - last); last = t; if (run) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const total = Math.min(document.documentElement.scrollHeight - innerHeight, innerHeight * 9);
  const t0 = performance.now();
  const dur = 6000;
  await new Promise((r) => {
    const step = () => {
      const p = Math.min(1, (performance.now() - t0) / dur);
      window.scrollTo(0, total * p);
      if (p < 1) requestAnimationFrame(step); else r();
    };
    requestAnimationFrame(step);
  });
  run = false;
  const sorted = [...frames].sort((a, b) => a - b);
  return {
    frames: frames.length,
    avgFps: Math.round(1000 / (frames.reduce((a, b) => a + b, 0) / frames.length)),
    p95FrameMs: Math.round(sorted[Math.floor(sorted.length * 0.95)]),
    over50ms: frames.filter((f) => f > 50).length,
  };
});
const m = await page.evaluate(() => window.__m);
await browser.close();

const blocking = m.long.reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
console.log(JSON.stringify({
  cpu,
  marks: m.marks,
  longTasks: m.long.length,
  blockingMs: blocking,
  worstTasks: [...m.long].sort((a, b) => b[1] - a[1]).slice(0, 6),
  scroll: fps,
  kb: Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k, Math.round(v / 1024)])),
}, null, 1));
