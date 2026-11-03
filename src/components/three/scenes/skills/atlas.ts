import * as React from "react";
import * as THREE from "three";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { CAT_COLOR, LUCIDE_ICONS, iconUrlOf, labelOf, type SkillNode } from "@/lib/skill-graph";

/** Chips are drawn the way the 2D graph draws them: a logo on a white disc with a category ring,
 *  a white line icon on a category disc, and the avatar for the hub. */
export const ATLAS_COLS = 8;
/** Share of a cell's half-width that the chip's radius fills (the rest keeps mipmaps from bleeding). */
export const CHIP_FILL = 0.88;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Lucide icons as SVG markup, rendered once into a detached element (no extra renderer needed). */
function lucideMarkup(names: string[]): Map<string, string> {
  const out = new Map<string, string>();
  const host = document.createElement("div");
  const root = createRoot(host);
  flushSync(() =>
    root.render(
      React.createElement(
        React.Fragment,
        null,
        names.map((name) => {
          const C = LUCIDE_ICONS[name];
          if (!C) return null;
          return React.createElement(
            "span",
            { key: name, "data-n": name },
            React.createElement(C, { color: "#ffffff", strokeWidth: 2, width: 96, height: 96 }),
          );
        }),
      ),
    ),
  );
  host.querySelectorAll("span[data-n]").forEach((span) => {
    const name = span.getAttribute("data-n");
    const svg = span.querySelector("svg");
    if (name && svg) {
      if (!svg.getAttribute("xmlns")) svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      out.set(name, svg.outerHTML);
    }
  });
  root.unmount();
  return out;
}

export interface Atlas {
  texture: THREE.CanvasTexture;
  /** uv origin (bottom-left) of each node's cell, in node order. */
  cells: Float32Array;
  /** uv size of one cell. */
  cell: number;
}

export async function buildChipAtlas(nodes: SkillNode[], cellPx: number): Promise<Atlas> {
  const size = cellPx * ATLAS_COLS;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const svgs = lucideMarkup(nodes.map((n) => n.lucide).filter((x): x is string => !!x));

  const images = await Promise.all(
    nodes.map((n) => {
      if (n.cat === "hub") return loadImage("/img/avatar.jpg");
      const url = iconUrlOf(n);
      if (url) return loadImage(url);
      const svg = n.lucide ? svgs.get(n.lucide) : undefined;
      return svg ? loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`) : Promise.resolve(null);
    }),
  );

  const cells = new Float32Array(nodes.length * 2);
  const r = (cellPx / 2) * CHIP_FILL;
  nodes.forEach((n, i) => {
    const cx = i % ATLAS_COLS;
    const cy = Math.floor(i / ATLAS_COLS);
    cells.set([cx / ATLAS_COLS, 1 - (cy + 1) / ATLAS_COLS], i * 2);
    const x = cx * cellPx + cellPx / 2;
    const y = cy * cellPx + cellPx / 2;
    const color = CAT_COLOR[n.cat];
    const img = images[i];
    const ring = Math.max(3, cellPx * 0.05);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (n.cat === "hub") {
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.save();
      ctx.clip();
      if (img) {
        // cover-fit the avatar into the disc
        const s = Math.max((r * 2) / img.width, (r * 2) / img.height);
        ctx.drawImage(img, x - (img.width * s) / 2, y - (img.height * s) / 2, img.width * s, img.height * s);
      }
      ctx.restore();
      ctx.lineWidth = ring * 1.3;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r - ring * 0.65, 0, Math.PI * 2);
      ctx.stroke();
    } else if (!iconUrlOf(n)) {
      ctx.fillStyle = color;
      ctx.fill();
      if (img) {
        const s = r * 1.0;
        ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
      }
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = ring;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r - ring / 2, 0, Math.PI * 2);
      ctx.stroke();
      if (img) {
        const box = r * 1.08;
        const ar = (img.width || 1) / (img.height || 1);
        const w = ar >= 1 ? box : box * ar;
        const h = ar >= 1 ? box / ar : box;
        ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
      }
    }
    ctx.restore();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return { texture, cells, cell: 1 / ATLAS_COLS };
}

export interface LabelAtlas {
  texture: THREE.CanvasTexture;
  /** u0, v0, u1, v1 per node. */
  uv: Float32Array;
  /** Half width and half height in CSS pixels per node. */
  half: Float32Array;
}

/**
 * Names as a two-channel mask: red is the letters, green the outline around them. The shader
 * colours them with the theme's foreground and background, so one texture serves both themes.
 */
export async function buildLabelAtlas(nodes: SkillNode[], scale = 2): Promise<LabelAtlas> {
  const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  const fontPx = 13 * scale;
  const font = `600 ${fontPx}px ${family}`;
  try {
    await document.fonts.load(font, "DevOps");
  } catch {
    /* the fallback font will do */
  }
  const pad = 5 * scale;
  const rowH = Math.ceil(fontPx * 1.25 + pad * 2);
  const W = 1024;
  const canvas = document.createElement("canvas");
  const measure = canvas.getContext("2d")!;
  measure.font = font;
  const boxes: { x: number; y: number; w: number }[] = [];
  let x = 0;
  let y = 0;
  for (const n of nodes) {
    const w = Math.ceil(measure.measureText(labelOf(n)).width + pad * 2);
    if (x + w > W) {
      x = 0;
      y += rowH;
    }
    boxes.push({ x, y, w });
    x += w + 2;
  }
  const H = THREE.MathUtils.ceilPowerOfTwo(y + rowH);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.font = font;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const uv = new Float32Array(nodes.length * 4);
  const half = new Float32Array(nodes.length * 2);
  nodes.forEach((n, i) => {
    const b = boxes[i];
    const tx = b.x + pad;
    const ty = b.y + rowH / 2 + scale * 0.5;
    ctx.strokeStyle = "#00ff00";
    ctx.lineWidth = 3.5 * scale;
    ctx.strokeText(labelOf(n), tx, ty);
    ctx.fillStyle = "#ff0000";
    ctx.fillText(labelOf(n), tx, ty);
    uv.set([b.x / W, 1 - (b.y + rowH) / H, (b.x + b.w) / W, 1 - b.y / H], i * 4);
    half.set([b.w / scale / 2, rowH / scale / 2], i * 2);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return { texture, uv, half };
}
