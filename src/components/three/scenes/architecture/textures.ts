import * as THREE from "three";

/** Small canvas textures drawn once in the browser: soft floor shadow, packet glow, selection glow. */

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A soft rounded-square shadow, white on transparent (tinted by the material). */
export const makeShadowTexture = () =>
  canvasTexture(128, (ctx, s) => {
    ctx.filter = "blur(10px)";
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(s * 0.22, s * 0.22, s * 0.56, s * 0.56, s * 0.08);
    ctx.fill();
  });

/** A round glow that fades to nothing at the edge. */
export const makeGlowTexture = () =>
  canvasTexture(64, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

/** A rounded-square ring of light, for the floor under the selected stop. */
export const makeHaloTexture = () =>
  canvasTexture(256, (ctx, s) => {
    const r = s * 0.06;
    const inset = s * 0.18;
    ctx.filter = "blur(14px)";
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.roundRect(inset, inset, s - inset * 2, s - inset * 2, r * 2);
    ctx.fill();
    ctx.filter = "blur(1.2px)";
    ctx.strokeStyle = "rgba(255,255,255,1)";
    ctx.lineWidth = s * 0.012;
    ctx.beginPath();
    ctx.roundRect(inset - s * 0.02, inset - s * 0.02, s - inset * 2 + s * 0.04, s - inset * 2 + s * 0.04, r * 2.2);
    ctx.stroke();
  });
