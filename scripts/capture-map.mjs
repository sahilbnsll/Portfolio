// Captures the static hero-map placeholders (public/img/map-light.webp, map-dark.webp).
// Same view the live map opens on (Sector 24, Gurugram, zoom 7.5, same marker), rendered with
// MapLibre from node_modules and encoded to WebP by Chromium's canvas. Re-run if the view changes:
//   node scripts/capture-map.mjs
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";

const CENTER = [77.0516, 28.4725];
const ZOOM = 7.5;
const W = 960;
const H = 256;
const STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
await page.setContent(`<!doctype html><html><head><style>html,body{margin:0}#map{width:${W}px;height:${H}px}</style></head><body><div id="map"></div></body></html>`);
await page.addStyleTag({ path: "node_modules/maplibre-gl/dist/maplibre-gl.css" });
await page.addScriptTag({ path: "node_modules/maplibre-gl/dist/maplibre-gl.js" });

for (const [theme, style] of Object.entries(STYLES)) {
  await page.evaluate(
    ({ style, center, zoom }) =>
      new Promise((resolve) => {
        window.__map?.remove();
        const map = new maplibregl.Map({ container: "map", style, center, zoom, attributionControl: false, interactive: false, preserveDrawingBuffer: true, fadeDuration: 0 });
        window.__map = map;
        // Same marker as src/components/ui/expand-map.tsx, without the animated ring.
        const el = document.createElement("div");
        el.innerHTML = '<span style="display:block;width:11px;height:11px;border-radius:50%;background:#0ea5e9;border:2.5px solid white;box-shadow:0 2px 10px rgba(14,165,233,0.6);"></span>';
        new maplibregl.Marker({ element: el }).setLngLat(center).addTo(map);
        map.once("idle", resolve);
      }),
    { style, center: CENTER, zoom: ZOOM },
  );
  await page.waitForTimeout(500);
  const png = await page.locator("#map").screenshot({ type: "png" });
  const webp = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext("2d").drawImage(img, 0, 0);
    return c.toDataURL("image/webp", 0.8).split(",")[1];
  }, png.toString("base64"));
  const out = `public/img/map-${theme}.webp`;
  writeFileSync(out, Buffer.from(webp, "base64"));
  console.log(out, Math.round(Buffer.from(webp, "base64").length / 1024) + " KB");
}
await browser.close();
