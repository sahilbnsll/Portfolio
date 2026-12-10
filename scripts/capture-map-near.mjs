// Street-level picture of Sector 72, Gurugram, for the opened location map (public/img/map-near-ink.webp;
// the dark theme shows it inverted). Map data © OpenStreetMap contributors, style from OpenFreeMap.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";
// MapLibre is not a dependency of the site: install it anywhere and pass its dist folder.
//   node scripts/capture-map-near.mjs <path-to>/maplibre-gl/dist
const ML = process.argv[2];
const CENTER = [77.0291, 28.4186];
const ZOOM = 13.5;
const W = 720, H = 480;
const STYLES = { ink: "https://tiles.openfreemap.org/styles/positron" };
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
await page.setContent(`<!doctype html><html><head><style>html,body{margin:0}#map{width:${W}px;height:${H}px}</style></head><body><div id="map"></div></body></html>`);
await page.addScriptTag({ path: ML + "/maplibre-gl.js" });
for (const [theme, style] of Object.entries(STYLES)) {
  await page.evaluate(({ style, center, zoom }) => new Promise((resolve) => {
    window.__map?.remove();
    const map = new maplibregl.Map({ container: "map", style, center, zoom, attributionControl: false, interactive: false, preserveDrawingBuffer: true, fadeDuration: 0 });
    window.__map = map;
    // reprinted like a manga background: paper ground, roads and labels in ink
    map.once("load", () => {
      for (const l of map.getStyle().layers) {
        const id = l.id;
        if (l.type === "background") map.setPaintProperty(id, "background-color", "#f4efe4");
        else if (l.type === "fill" && /building/.test(id)) map.setPaintProperty(id, "fill-color", "#d9d2c3");
        else if (l.type === "fill" && /water/.test(id)) map.setPaintProperty(id, "fill-color", "#bdb6a8");
        else if (l.type === "fill") map.setPaintProperty(id, "fill-color", "#ece6d8");
        else if (l.type === "line" && /casing/.test(id)) map.setPaintProperty(id, "line-color", "#15171a");
        else if (l.type === "line" && /highway|road|street|path|track|tunnel|bridge|transport/.test(id)) map.setPaintProperty(id, "line-color", /motorway|trunk|primary|major/.test(id) ? "#15171a" : "#6b665d");
        else if (l.type === "line" && /boundary/.test(id)) map.setPaintProperty(id, "line-color", "#8a8478");
        else if (l.type === "line" && /water|river/.test(id)) map.setPaintProperty(id, "line-color", "#8a8478");
        else if (l.type === "symbol" && map.getPaintProperty(id, "text-color") !== undefined) {
          map.setPaintProperty(id, "text-color", "#15171a");
          map.setPaintProperty(id, "text-halo-color", "#f4efe4");
        }
      }
      map.once("idle", resolve);
    });
  }), { style, center: CENTER, zoom: ZOOM });
  await page.waitForTimeout(500);
  const png = await page.locator("#map").screenshot({ type: "png" });
  const webp = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext("2d").drawImage(img, 0, 0);
    return c.toDataURL("image/webp", 0.6).split(",")[1];
  }, png.toString("base64"));
  const out = `public/img/map-near-${theme}.webp`;
  writeFileSync(out, Buffer.from(webp, "base64"));
  console.log(out, Math.round(Buffer.from(webp, "base64").length / 1024) + " KB");
}
await browser.close();
