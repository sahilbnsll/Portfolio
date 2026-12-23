"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/* ──────────────────────────────────────────────────────────────────────────
   Paper Plane — a contact form that folds itself into a plane and flies.
   Adapted from the Paper Plane component by MouseUI (mouseui.21st.dev).

   The form is a letter. Write it, hit send, and the sheet — with your
   words on it — folds into a paper plane in real 3D: corners to the
   centre, again, in half, wings down. Then it banks, winds up and flies
   off the page with a dotted trail, and a card unfolds where the letter was.

   Changes for this portfolio (ported from the marketing portfolio's version):
   - fonts come from next/font/local (--font-hand: Comic Neue lettering, --font-comic: Bangers caps, --font-sans), no external CSS
   - colours follow the site palette (cream paper, ink, rust stamp)
   - onSubmit can report failure; the card then offers an email fallback and a retry
   - name is required, there's a honeypot field, and inputs are 16px so iOS doesn't zoom

   WebGL2 for the plane, 2D canvas for the letter texture and trail.
   Falls back to a simple fade without WebGL or with reduced motion.
   ────────────────────────────────────────────────────────────────────────── */

export type PaperPlaneData = { name: string; email: string; company?: string; message: string; /** honeypot */ website?: string };
export type PaperPlaneResult = { ok: true } | { ok: false; error?: string };

export type PaperPlaneProps = {
  /** who the letter is addressed to */
  to?: string;
  /** return `{ ok: false }` to show the error card instead of the thank-you */
  onSubmit?: (data: PaperPlaneData) => void | PaperPlaneResult | Promise<void | PaperPlaneResult>;
  /** headline on the thank-you card */
  sentTitle?: string;
  /** line under the headline; defaults to "<to> will read it soon…" */
  sentText?: (data: PaperPlaneData) => React.ReactNode;
  placeholder?: string;
  /** words already on the page when the letter opens, e.g. from the savings estimator; only used while the letter is empty */
  draft?: string;
  /** colour of the stamp and error text */
  accent?: string;
  /** link offered when sending fails, e.g. a prefilled mailto: */
  fallbackHref?: (data: PaperPlaneData) => string;
  className?: string;
  style?: React.CSSProperties;
};

const PAPER = "#fdf8ee";
const INK = "#15171A";
const RULE = "rgba(84,80,70,.16)";

/* ── tiny vector + matrix kit ──────────────────────────────────────────── */

type V3 = number[];
type M4 = Float32Array;

function rotAbout(p: V3, a: V3, u: V3, th: number): V3 {
  const vx = p[0] - a[0],
    vy = p[1] - a[1],
    vz = p[2] - a[2];
  const c = Math.cos(th),
    s = Math.sin(th);
  const cx = u[1] * vz - u[2] * vy,
    cy = u[2] * vx - u[0] * vz,
    cz = u[0] * vy - u[1] * vx;
  const d = (u[0] * vx + u[1] * vy + u[2] * vz) * (1 - c);
  return [a[0] + vx * c + cx * s + u[0] * d, a[1] + vy * c + cy * s + u[1] * d, a[2] + vz * c + cz * s + u[2] * d];
}

function m4(): M4 {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
}
function mul(a: M4, b: M4): M4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
}
function tr(x: number, y: number, z: number): M4 {
  const m = m4();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}
function rx(t: number): M4 {
  const m = m4(),
    c = Math.cos(t),
    s = Math.sin(t);
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
}
function ry(t: number): M4 {
  const m = m4(),
    c = Math.cos(t),
    s = Math.sin(t);
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
}
function rz(t: number): M4 {
  const m = m4(),
    c = Math.cos(t),
    s = Math.sin(t);
  m[0] = c;
  m[1] = s;
  m[4] = -s;
  m[5] = c;
  return m;
}
function sc(k: number): M4 {
  const m = m4();
  m[0] = m[5] = m[10] = k;
  return m;
}
function persp(fov: number, asp: number, n: number, f: number): M4 {
  const m = new Float32Array(16);
  const t = 1 / Math.tan(fov / 2);
  m[0] = t / asp;
  m[5] = t;
  m[10] = (f + n) / (n - f);
  m[11] = -1;
  m[14] = (2 * f * n) / (n - f);
  return m;
}
function xf(m: M4, p: V3): V3 {
  const x = p[0],
    y = p[1],
    z = p[2];
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w];
}

/* ── the fold model ────────────────────────────────────────────────────── */

type Vert = { u: number; v: number; st: V3[] };
type Rot = { side: (p: V3) => boolean; axisA: V3; axisU: V3; th: number; lift: number; dist: (p: V3) => number };
type Stage = { rots: Rot[] };

function buildPlane(W: number, H: number) {
  const hw = W / 2,
    hh = H / 2;
  const verts = [] as Vert[];
  let tris = [] as number[][];
  const GX = 4,
    GY = 5;
  for (let j = 0; j <= GY; j++)
    for (let i = 0; i <= GX; i++) {
      const x = -hw + (W * i) / GX,
        y = -hh + (H * j) / GY;
      verts.push({ u: i / GX, v: j / GY, st: [[x, y, 0]] });
    }
  for (let j = 0; j < GY; j++)
    for (let i = 0; i < GX; i++) {
      const a = j * (GX + 1) + i,
        b = a + 1,
        c = a + GX + 2,
        d = a + GX + 1;
      tris.push([a, b, c], [a, c, d]);
    }

  let edgeCache = {} as Record<string, number>;

  /** split every triangle by a 2D line evaluated on stage `ls` positions */
  const split = (ls: number, a: number[], d: number[]) => {
    edgeCache = {};
    const sd = (i: number) => {
      const p = verts[i].st[ls];
      return d[0] * (p[1] - a[1]) - d[1] * (p[0] - a[0]);
    };
    const mid = (i: number, j: number) => {
      const key = i < j ? i + "-" + j : j + "-" + i;
      const hit = edgeCache[key];
      if (hit !== undefined) return hit;
      const si = sd(i),
        sj = sd(j);
      const t = si / (si - sj);
      const A = verts[i],
        B = verts[j];
      const st = A.st.map((p, k) => [p[0] + (B.st[k][0] - p[0]) * t, p[1] + (B.st[k][1] - p[1]) * t, p[2] + (B.st[k][2] - p[2]) * t]);
      verts.push({ u: A.u + (B.u - A.u) * t, v: A.v + (B.v - A.v) * t, st });
      edgeCache[key] = verts.length - 1;
      return verts.length - 1;
    };
    const out = [] as number[][];
    const eps = 0.01;
    for (const t of tris) {
      const s = t.map(sd);
      if (s.every((x) => x >= -eps) || s.every((x) => x <= eps)) {
        out.push(t);
        continue;
      }
      const pos = [] as number[],
        neg = [] as number[];
      for (let k = 0; k < 3; k++) {
        const i = t[k],
          j = t[(k + 1) % 3];
        const si = s[k],
          sj = s[(k + 1) % 3];
        if (si >= -eps) pos.push(i);
        if (si <= eps) neg.push(i);
        if ((si > eps && sj < -eps) || (si < -eps && sj > eps)) {
          const m = mid(i, j);
          pos.push(m);
          neg.push(m);
        }
      }
      for (const poly of [pos, neg]) for (let k = 1; k < poly.length - 1; k++) out.push([poly[0], poly[k], poly[k + 1]]);
    }
    tris = out;
  };

  const sideFn = (ls: number, a: number[], d: number[], probe: number[]) => {
    const sgn = Math.sign(d[0] * (probe[1] - a[1]) - d[1] * (probe[0] - a[0]));
    return {
      side: (p: V3) => sgn * (d[0] * (p[1] - a[1]) - d[1] * (p[0] - a[0])) > 0.01,
      dist: (p: V3) => Math.abs(d[0] * (p[1] - a[1]) - d[1] * (p[0] - a[0])),
      ls,
    };
  };

  const norm = (x: number, y: number) => {
    const l = Math.hypot(x, y);
    return [x / l, y / l];
  };

  const stages = [] as Stage[];
  const sideStage = [] as number[][];

  /* rotation sign so the moving side swings toward the viewer (+z) */
  const signFor = (a: V3, u: V3, probe: V3, wantUp: boolean) => {
    const r = rotAbout(probe, a, u, Math.PI / 2);
    return r[2] > probe[2] === wantUp ? 1 : -1;
  };

  const addStage = (defs: { ls: number; a: number[]; d: number[]; probe: number[]; th: number; lift: number; axis?: (st: number) => { A: V3; U: V3 }; up: boolean }[]) => {
    const k = stages.length; // new stage index k+1 built from st[k]
    for (const df of defs) split(df.ls, df.a, df.d);
    const rots = [] as Rot[];
    const lsList = [] as number[];
    for (const df of defs) {
      const sf = sideFn(df.ls, df.a, df.d, df.probe);
      const ax = df.axis ? df.axis(k) : { A: [df.a[0], df.a[1], 0], U: [df.d[0], df.d[1], 0] };
      const probe3: V3 = [df.probe[0], df.probe[1], 0];
      const sgn = signFor(ax.A, ax.U, df.axis ? rotAbout(probe3, [0, 0, 0], [0, 1, 0], 0) : probe3, df.up);
      rots.push({ side: sf.side, dist: sf.dist, axisA: ax.A, axisU: ax.U, th: df.th * sgn, lift: df.lift });
      lsList.push(df.ls);
    }
    stages.push({ rots });
    sideStage.push(lsList);
    for (const vt of verts) {
      const prev = vt.st[k];
      let next = prev;
      for (let r = 0; r < rots.length; r++) {
        const R = rots[r];
        const sp = vt.st[lsList[r]];
        if (R.side(sp)) {
          next = rotAbout(prev, R.axisA, R.axisU, R.th);
          if (R.lift) next = [next[0], next[1], next[2] + R.lift * Math.min(1, R.dist(sp) / 18)];
          break;
        }
      }
      vt.st[k + 1] = next;
    }
  };

  /* 1 · top corners to the centre line */
  const L1 = norm(-hw, -hw);
  const R1 = norm(hw, -hw);
  addStage([
    { ls: 0, a: [0, hh], d: L1, probe: [-hw, hh], th: Math.PI, lift: 1.4, up: true },
    { ls: 0, a: [0, hh], d: R1, probe: [hw, hh], th: Math.PI, lift: 1.4, up: true },
  ]);
  /* 2 · the new edges to the centre again */
  const b = Math.tan(Math.PI / 8);
  addStage([
    { ls: 1, a: [0, hh], d: norm(-b, -1), probe: [-hw, -hh * 0.2], th: Math.PI, lift: 3.2, up: true },
    { ls: 1, a: [0, hh], d: norm(b, -1), probe: [hw, -hh * 0.2], th: Math.PI, lift: 3.2, up: true },
  ]);
  /* 3 · fold in half: both halves rise into a V around the keel */
  const keel = (80 * Math.PI) / 180;
  addStage([
    { ls: 2, a: [0, 0], d: [0, 1], probe: [-hw, 0], th: keel, lift: 0, up: true },
    { ls: 2, a: [0, 0], d: [0, -1], probe: [hw, 0], th: keel, lift: 0, up: true },
  ]);
  /* 4 · wings back out to level */
  const dk = Math.max(14, W * 0.1);
  const s3 = stages[2];
  const hingeL = rotAbout([-dk, 0, 0], s3.rots[0].axisA, s3.rots[0].axisU, s3.rots[0].th);
  const hingeR = rotAbout([dk, 0, 0], s3.rots[1].axisA, s3.rots[1].axisU, s3.rots[1].th);
  const wingTh = keel;
  addStage([
    { ls: 2, a: [-dk, 0], d: [0, 1], probe: [-hw, 0], th: wingTh, lift: 0, axis: () => ({ A: hingeL, U: [0, 1, 0] }), up: false },
    { ls: 2, a: [dk, 0], d: [0, -1], probe: [hw, 0], th: wingTh, lift: 0, axis: () => ({ A: hingeR, U: [0, 1, 0] }), up: false },
  ]);
  /* pick the wing direction that lands level with the hinge */
  for (let r = 0; r < 2; r++) {
    const R = stages[3].rots[r];
    const tip = rotAbout(r === 0 ? [-hw, 0, 0] : [hw, 0, 0], s3.rots[r].axisA, s3.rots[r].axisU, s3.rots[r].th);
    const a1 = rotAbout(tip, R.axisA, R.axisU, R.th);
    const a2 = rotAbout(tip, R.axisA, R.axisU, -R.th);
    if (Math.abs(a2[2] - R.axisA[2]) < Math.abs(a1[2] - R.axisA[2])) {
      R.th = -R.th;
    }
  }
  /* recompute stage 4 with the chosen directions */
  for (const vt of verts) {
    const prev = vt.st[3];
    let next = prev;
    for (let r = 0; r < 2; r++) {
      const R = stages[3].rots[r];
      if (R.side(vt.st[2])) {
        next = rotAbout(prev, R.axisA, R.axisU, R.th);
        break;
      }
    }
    vt.st[4] = next;
  }

  const idx = new Uint16Array(tris.flat());
  const uv = new Float32Array(verts.length * 2);
  verts.forEach((v, i) => {
    uv[i * 2] = v.u;
    uv[i * 2 + 1] = v.v;
  });

  /** positions at stage s (0–4) with progress t into stage s+1 */
  const pose = (s: number, t: number, out: Float32Array) => {
    for (let i = 0; i < verts.length; i++) {
      const vt = verts[i];
      let p = vt.st[s];
      if (s < 4 && t > 0) {
        const st = stages[s];
        const ls = sideStage[s];
        for (let r = 0; r < st.rots.length; r++) {
          const R = st.rots[r];
          const sp = vt.st[ls[r]];
          if (R.side(sp)) {
            p = rotAbout(p, R.axisA, R.axisU, R.th * t);
            if (R.lift) p = [p[0], p[1], p[2] + R.lift * t * Math.min(1, R.dist(sp) / 18)];
            break;
          }
        }
      }
      out[i * 3] = p[0];
      out[i * 3 + 1] = p[1];
      out[i * 3 + 2] = p[2];
    }
    return out;
  };

  return { count: verts.length, idx, uv, pose, nose: [0, hh, 0] as V3 };
}

/* ── letter texture ────────────────────────────────────────────────────── */

type Fonts = { hand: string; comic: string; sans: string };

function wrap(c: CanvasRenderingContext2D, text: string, maxW: number) {
  const out = [] as string[];
  for (const para of text.split("\n")) {
    let line = "";
    for (const w of para.split(/\s+/)) {
      const t = line ? line + " " + w : w;
      if (c.measureText(t).width > maxW && line) {
        out.push(line);
        line = w;
      } else line = t;
    }
    out.push(line);
  }
  return out;
}

const dateLabel = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).toUpperCase();

function drawLetter(cv: HTMLCanvasElement, W: number, H: number, dpr: number, d: PaperPlaneData, to: string, accent: string, f: Fonts) {
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const c = cv.getContext("2d")!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = PAPER;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < (W * H) / 18; i++) {
    c.fillStyle = Math.random() < 0.5 ? "rgba(120,100,70,.05)" : "rgba(255,255,255,.6)";
    c.fillRect(Math.random() * W, Math.random() * H, 1, 1);
  }
  const pad = W * 0.09;
  c.strokeStyle = RULE;
  c.lineWidth = 1;
  for (let y = H * 0.3; y < H - pad * 0.8; y += 30) {
    c.beginPath();
    c.moveTo(pad, y);
    c.lineTo(W - pad, y);
    c.stroke();
  }
  /* the inked panel frame, so the plane keeps the page's outline as it folds */
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.strokeRect(1, 1, W - 2, H - 2);
  /* stamp */
  const sw = W * 0.16,
    sh = sw * 1.2,
    sx = W - pad - sw,
    sy = pad * 0.8;
  c.fillStyle = "#fff";
  c.fillRect(sx - 3, sy - 3, sw + 6, sh + 6);
  c.fillStyle = accent;
  c.fillRect(sx, sy, sw, sh);
  c.fillStyle = "rgba(255,255,255,.92)";
  c.beginPath();
  const cx = sx + sw / 2,
    cy = sy + sh * 0.46,
    k = sw * 0.28;
  c.moveTo(cx - k, cy + k * 0.2);
  c.lineTo(cx + k, cy - k * 0.6);
  c.lineTo(cx - k * 0.1, cy + k * 0.7);
  c.closePath();
  c.fill();
  c.font = `400 ${sw * 0.16}px ${f.comic}`;
  c.textAlign = "center";
  c.fillText("AIR MAIL", cx, sy + sh * 0.88);
  c.textAlign = "left";
  c.fillStyle = "rgba(22,22,19,.6)";
  c.font = `700 ${Math.max(10, W * 0.028)}px ${f.hand}`;
  c.fillText("TO · " + to.toUpperCase(), pad, pad * 1.1);
  c.fillText(dateLabel(), pad, pad * 1.1 + W * 0.04);
  // the title in comic caps over an accent drop, as on the page
  const dear = ("Dear " + to + ",").toUpperCase();
  c.font = `400 ${W * 0.085}px ${f.comic}`;
  c.fillStyle = accent;
  c.fillText(dear, pad + 2, H * 0.3 - 6);
  c.fillStyle = INK;
  c.fillText(dear, pad, H * 0.3 - 8);
  c.font = `700 ${W * 0.043}px ${f.hand}`;
  const lines = wrap(c, (d.message || "…").toUpperCase(), W - pad * 2);
  lines.slice(0, Math.floor((H * 0.45) / 30)).forEach((l, i) => c.fillText(l, pad, H * 0.3 + 30 * (i + 1) - 9));
  c.font = `400 ${W * 0.06}px ${f.comic}`;
  c.textAlign = "right";
  const company = d.company?.trim();
  c.fillText(("— " + (d.name || "a friend")).toUpperCase(), W - pad, H - pad * (company ? 1.7 : 1.25));
  c.font = `700 ${Math.max(10, W * 0.028)}px ${f.hand}`;
  c.fillStyle = "rgba(22,22,19,.6)";
  if (company) c.fillText(company.toUpperCase(), W - pad, H - pad * 1.15);
  c.fillText(d.email, W - pad, H - pad * 0.7);
}

/* ── the flight ────────────────────────────────────────────────────────── */

const VS = `#version 300 es
in vec3 p; in vec2 uv; uniform mat4 mv; uniform mat4 pr; out vec2 vUv; out vec3 vP;
void main(){ vUv = uv; vec4 w = mv * vec4(p,1.); vP = w.xyz; gl_Position = pr * w; }`;
const FS = `#version 300 es
precision highp float; in vec2 vUv; in vec3 vP; uniform sampler2D tx; uniform float fade; out vec4 o;
void main(){
  vec3 n = normalize(cross(dFdx(vP), dFdy(vP)));
  vec3 L = normalize(vec3(-.55,.35,.76));
  float d = abs(dot(n, L));
  float sh = .6 + .44 * d + .06 * pow(d, 30.);
  vec3 c = gl_FrontFacing ? texture(tx, vUv).rgb : vec3(.975,.955,.915);
  o = vec4(c * sh, fade);
}`;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

function fly(rect: DOMRect, tex: HTMLCanvasElement, onDone: () => void) {
  const vw = window.innerWidth,
    vh = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const wrapEl = document.createElement("div");
  wrapEl.setAttribute("aria-hidden", "true");
  wrapEl.style.cssText = "position:fixed;inset:0;z-index:2147483000;pointer-events:none";
  const cv = document.createElement("canvas");
  cv.width = Math.round(vw * dpr);
  cv.height = Math.round(vh * dpr);
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const trail = document.createElement("canvas");
  trail.width = cv.width;
  trail.height = cv.height;
  trail.style.cssText = cv.style.cssText;
  wrapEl.appendChild(trail);
  wrapEl.appendChild(cv);
  document.body.appendChild(wrapEl);

  const gl = cv.getContext("webgl2", { antialias: true, premultipliedAlpha: false, alpha: true });
  if (!gl) {
    wrapEl.remove();
    onDone();
    return () => {};
  }
  const sh = (t: number, s: string) => {
    const x = gl.createShader(t)!;
    gl.shaderSource(x, s);
    gl.compileShader(x);
    return x;
  };
  const pg = gl.createProgram()!;
  gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pg);
  gl.useProgram(pg);

  const W = rect.width,
    H = rect.height;
  const P = buildPlane(W, H);
  const pos = new Float32Array(P.count * 3);
  const pb = gl.createBuffer();
  const ub = gl.createBuffer();
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, ub);
  gl.bufferData(gl.ARRAY_BUFFER, P.uv, gl.STATIC_DRAW);
  const aUv = gl.getAttribLocation(pg, "uv");
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, pb);
  gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
  const aP = gl.getAttribLocation(pg, "p");
  gl.enableVertexAttribArray(aP);
  gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, P.idx, gl.STATIC_DRAW);

  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const fov = (30 * Math.PI) / 180;
  const D = vh / 2 / Math.tan(fov / 2);
  const pr = persp(fov, vw / vh, 20, D * 6);
  const view = tr(0, 0, -D);
  const uMv = gl.getUniformLocation(pg, "mv");
  const uPr = gl.getUniformLocation(pg, "pr");
  const uFade = gl.getUniformLocation(pg, "fade");
  gl.uniformMatrix4fv(uPr, false, pr);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.viewport(0, 0, cv.width, cv.height);

  const cx0 = rect.left + W / 2 - vw / 2;
  const cy0 = vh / 2 - (rect.top + H / 2);
  const tc = trail.getContext("2d")!;
  const pts = [] as number[][];

  /* timeline (s) */
  const T = { f1: [0.15, 0.75], f2: [0.8, 1.35], f3: [1.4, 1.9], f4: [1.95, 2.35], tilt: [1.2, 2.3], launch: [2.55, 3.75] };
  const span = (r: number[], s: number) => clamp01((s - r[0]) / (r[1] - r[0]));
  const t0 = performance.now();
  let raf = 0;
  let done = false;
  const frame = (now: number) => {
    const s = (now - t0) / 1000;
    let stage = 0,
      prog = 0;
    if (s >= T.f4[0]) {
      stage = 3;
      prog = ease(span(T.f4, s));
    } else if (s >= T.f3[0]) {
      stage = 2;
      prog = ease(span(T.f3, s));
    } else if (s >= T.f2[0]) {
      stage = 1;
      prog = ease(span(T.f2, s));
    } else {
      stage = 0;
      prog = ease(span(T.f1, s));
    }
    if (prog >= 1 && stage < 3) {
      stage++;
      prog = 0;
    }
    if (stage === 3 && prog >= 1) {
      stage = 4;
      prog = 0;
    }
    P.pose(stage, prog, pos);
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);

    /* pose of the whole sheet */
    const tl = ease(span(T.tilt, s));
    const ln = span(T.launch, s);
    const pitch = ((-58 * Math.PI) / 180) * tl;
    const yaw = ((-38 * Math.PI) / 180) * tl;
    const roll = Math.sin(s * 7) * 0.16 * ln * (1 - ln) * 4 - ((6 * Math.PI) / 180) * tl;
    const k = 1 - 0.12 * tl;
    const lift = -H * 0.22 * tl;
    const dist = ln < 0.14 ? -50 * Math.sin((ln / 0.14) * Math.PI * 0.5) : -50 + Math.pow((ln - 0.14) / 0.86, 2.2) * Math.max(vw, vh) * 2.4;
    const rot = mul(rz(yaw), mul(rx(pitch), ry(roll)));
    const dir = xf(rot, [0, 1, 0]);
    const base = tr(cx0 + dir[0] * dist, cy0 + dir[1] * dist, dir[2] * dist);
    const model = mul(base, mul(rot, mul(sc(k), tr(0, lift / k, 0))));
    const mv = mul(view, model);
    gl.uniformMatrix4fv(uMv, false, mv);
    gl.uniform1f(uFade, 1 - clamp01((ln - 0.85) / 0.15));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, P.idx.length, gl.UNSIGNED_SHORT, 0);

    /* dotted contrail from the tail */
    if (ln > 0.12) {
      const tail = xf(mul(pr, mv), [0, -H * 0.35, 0]);
      pts.push([(tail[0] * 0.5 + 0.5) * trail.width, (0.5 - tail[1] * 0.5) * trail.height]);
    }
    tc.clearRect(0, 0, trail.width, trail.height);
    /* soft shadow on the page, drifting away as the plane lifts */
    {
      const c = xf(mul(pr, mv), [0, H * 0.05, 0]);
      const px = (c[0] * 0.5 + 0.5) * trail.width;
      const py = (0.5 - c[1] * 0.5) * trail.height;
      const up = tl * 0.6 + ln * 2;
      const r = (W * 0.32 * (1 - 0.35 * tl) + up * 40) * dpr;
      const a = 0.22 * (1 - clamp01(ln * 1.6)) * clamp01(s / 0.3);
      if (a > 0.003) {
        const ox = (18 + up * 60) * dpr,
          oy = (26 + up * 80) * dpr;
        const g = tc.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r);
        g.addColorStop(0, `rgba(40,30,10,${a.toFixed(3)})`);
        g.addColorStop(1, "rgba(40,30,10,0)");
        tc.fillStyle = g;
        tc.beginPath();
        tc.ellipse(px + ox, py + oy, r, r * 0.62, -0.5, 0, Math.PI * 2);
        tc.fill();
      }
    }
    if (pts.length > 1) {
      tc.lineWidth = 2.2 * dpr;
      tc.setLineDash([2 * dpr, 9 * dpr]);
      tc.lineCap = "round";
      tc.strokeStyle = `rgba(253,248,238,${(0.85 * (1 - clamp01((s - T.launch[1] + 0.1) / 0.8))).toFixed(3)})`;
      tc.beginPath();
      tc.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) tc.lineTo(pts[i][0], pts[i][1]);
      tc.stroke();
    }
    if (s > T.launch[0] + 0.9 && !done) {
      done = true;
      onDone();
    }
    if (s < T.launch[1] + 0.9) raf = requestAnimationFrame(frame);
    else wrapEl.remove();
  };
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    wrapEl.remove();
  };
}

/* ── component ─────────────────────────────────────────────────────────── */

type Phase = "write" | "folding" | "sent";
type Outcome = { state: "pending" } | { state: "ok" } | { state: "error"; message: string };

const FAIL = "The letter couldn't be delivered.";

export function PaperPlane({
  to = "Sahil",
  onSubmit,
  sentTitle = "Your letter is in the air",
  sentText,
  placeholder = "Write anything: a role, a team, a problem worth solving…",
  draft,
  accent = "#C2410C",
  fallbackHref,
  className,
  style,
}: PaperPlaneProps) {
  // Scopes the styles below. Named from the only prop they use, not useId: the id the server
  // renders and the one the browser hydrates can differ, and the class must match on both.
  const sc2 = "pp-" + accent.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  const [phase, setPhase] = React.useState<Phase>("write");
  const [outcome, setOutcome] = React.useState<Outcome>({ state: "pending" });
  const [data, setData] = React.useState<PaperPlaneData>({ name: "", email: "", company: "", message: "", website: "" });
  const [date, setDate] = React.useState("");
  const [err, setErr] = React.useState("");
  const [shake, setShake] = React.useState(0);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const cardRef = React.useRef<HTMLFormElement | null>(null);
  const stop = React.useRef<null | (() => void)>(null);

  // The date is set after mount so the server and browser render the same markup.
  React.useEffect(() => setDate(dateLabel()), []);
  React.useEffect(() => {
    if (draft) setData((d) => (d.message ? d : { ...d, message: draft }));
  }, [draft]);
  React.useEffect(() => () => stop.current?.(), []);

  const fail = (msg: string) => {
    setErr(msg);
    setShake((s) => s + 1);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== "write") return;
    if (!data.message.trim()) return fail("Write a few words first.");
    if (!data.name.trim()) return fail("Sign it with your name.");
    if (!/^\S+@\S+\.\S+$/.test(data.email.trim())) return fail("Add your email for the reply.");
    setErr("");

    setOutcome({ state: "pending" });
    Promise.resolve(onSubmit?.(data))
      .then((r) => setOutcome(r && r.ok === false ? { state: "error", message: r.error || FAIL } : { state: "ok" }))
      .catch(() => setOutcome({ state: "error", message: FAIL }));

    const card = cardRef.current;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!card || reduced) {
      setPhase("sent");
      return;
    }
    (document.activeElement as HTMLElement | null)?.blur();
    const css = rootRef.current ? getComputedStyle(rootRef.current) : null;
    const fonts: Fonts = {
      hand: `${css?.getPropertyValue("--font-hand").trim() || "cursive"}, "Segoe Print", cursive`,
      comic: `${css?.getPropertyValue("--font-comic").trim() || "Impact"}, Impact, sans-serif`,
      sans: `${css?.getPropertyValue("--font-sans").trim() || "system-ui"}, system-ui, sans-serif`,
    };
    try {
      await Promise.all([document.fonts?.load(`700 30px ${fonts.hand}`), document.fonts?.load(`400 30px ${fonts.comic}`)]);
    } catch {}
    const rect = card.getBoundingClientRect();
    const tex = document.createElement("canvas");
    drawLetter(tex, rect.width, rect.height, Math.min(2, window.devicePixelRatio || 1), data, to, accent, fonts);
    setPhase("folding");
    stop.current = fly(rect, tex, () => setPhase("sent"));
  };

  const writeAnother = () => {
    setData({ ...data, message: "" });
    setPhase("write");
  };
  const tryAgain = () => setPhase("write");

  const css = `
.${sc2}{--ac:${accent};font-family:var(--font-sans),system-ui,sans-serif;container-type:inline-size}
.${sc2} .pp-slot{position:relative;width:100%;max-width:460px;margin:0 auto;aspect-ratio:440/580;min-height:440px}
.${sc2} .pp-paper{position:absolute;inset:0;display:flex;flex-direction:column;padding:9% 9% 7%;background:${PAPER};color:${INK};border:2px solid ${INK};border-radius:4px;box-shadow:8px 8px 0 ${INK}}
.${sc2} .pp-paper .pp-ruled{background-image:repeating-linear-gradient(transparent 0 29px,${RULE} 29px 30px);background-attachment:local}
.${sc2} .pp-paper[data-hide]{visibility:hidden}
.${sc2} .pp-paper[data-shake]{animation:${sc2}sh .45s cubic-bezier(.3,1.6,.5,1)}
@keyframes ${sc2}sh{20%{transform:translateX(-8px) rotate(-.6deg)}50%{transform:translateX(7px) rotate(.5deg)}80%{transform:translateX(-3px)}}
.${sc2} .pp-meta{font-family:var(--font-hand),"Comic Sans MS",cursive;font-weight:700;font-size:clamp(10px,2.8cqw,12.5px);letter-spacing:.08em;text-transform:uppercase;color:rgba(22,22,19,.66);line-height:1.6;min-height:3.2em}
.${sc2} .pp-stamp{position:absolute;right:9%;top:6.5%;width:16%;aspect-ratio:1/1.2;background:var(--ac);outline:3px solid #fff;border:2px solid ${INK};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6%;color:#fff;font-family:var(--font-comic),Impact,sans-serif;font-size:clamp(9px,2.6cqw,12px);font-weight:400;letter-spacing:.08em;box-shadow:3px 3px 0 ${INK};transform:rotate(3deg)}
.${sc2} .pp-stamp svg{width:46%}
.${sc2} .pp-dear{margin-bottom:0;font-family:var(--font-comic),Impact,sans-serif;font-weight:400;font-size:clamp(28px,8.4cqw,37px);letter-spacing:.03em;text-transform:uppercase;line-height:30px;color:${INK};text-shadow:2px 2px 0 var(--ac)}
.${sc2} .pp-msg{all:unset;display:block;width:100%;flex:1;min-height:60px;margin-top:0;font-family:var(--font-hand),"Comic Sans MS",cursive;font-weight:700;font-size:clamp(15px,4.3cqw,18.5px);letter-spacing:.02em;text-transform:uppercase;line-height:30px;color:${INK};resize:none;white-space:pre-wrap;overflow:auto}
.${sc2} .pp-msg::placeholder{color:rgba(22,22,19,.38);font-style:italic}
.${sc2} .pp-row{display:flex;gap:10px;margin-top:8px}
.${sc2} .pp-row + .pp-row{margin-top:2px}
.${sc2} .pp-in{all:unset;box-sizing:border-box;flex:1;min-width:0;height:38px;border-bottom:2px dashed rgba(22,22,19,.3);font-family:var(--font-hand),"Comic Sans MS",cursive;font-weight:700;font-size:16px;letter-spacing:.04em;color:${INK};padding:0 2px;transition:border-color .2s}
.${sc2} .pp-in::placeholder{color:rgba(22,22,19,.45);text-transform:uppercase;font-size:14px}
.${sc2} .pp-in:focus{border-bottom-color:var(--ac);border-bottom-style:solid}
.${sc2} .pp-msg:focus-visible{outline:none}
.${sc2} .pp-msg.pp-ruled:focus{background-image:repeating-linear-gradient(transparent 0 28px,var(--ac) 28px 30px)}
.${sc2} .pp-in:hover{border-bottom-color:rgba(22,22,19,.6)}
.${sc2} .pp-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px}
.${sc2} .pp-err{font-family:var(--font-hand),"Comic Sans MS",cursive;font-size:13.5px;font-weight:700;line-height:1.3;color:#c23d24;min-height:1em}
.${sc2} .pp-send{all:unset;box-sizing:border-box;display:inline-flex;flex-shrink:0;align-items:center;gap:8px;height:46px;padding:0 18px 0 18px;border:2px solid ${INK};border-radius:6px;background:${INK};color:${PAPER};font-family:var(--font-comic),Impact,sans-serif;font-size:19px;font-weight:400;letter-spacing:.07em;text-transform:uppercase;cursor:pointer;white-space:nowrap;box-shadow:4px 4px 0 var(--ac);transition:transform .15s ease,box-shadow .15s ease}
.${sc2} .pp-send:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 var(--ac)}
.${sc2} .pp-send:active{transform:translate(3px,3px);box-shadow:1px 1px 0 var(--ac)}
.${sc2} .pp-send:hover svg{transform:translate(3px,-3px) rotate(-6deg)}
.${sc2} .pp-send svg{width:18px;height:18px;transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
.${sc2} .pp-send:focus-visible{outline:2px solid ${INK};outline-offset:3px}
.${sc2} .pp-send[disabled]{cursor:wait;opacity:.8}
.${sc2} .pp-sent{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:14px;padding:10%;border:2px solid ${INK};border-radius:4px;background:${PAPER};color:${INK};box-shadow:8px 8px 0 ${INK};animation:${sc2}in .7s cubic-bezier(.2,.9,.2,1) both}
@keyframes ${sc2}in{from{opacity:0;transform:scale(.94) translateY(10px)}}
.${sc2} .pp-sent h3{margin:0;font-family:var(--font-comic),Impact,sans-serif;font-weight:400;text-transform:uppercase;font-size:clamp(30px,9cqw,44px);line-height:.95;letter-spacing:.03em;text-shadow:3px 3px 0 var(--ac)}
.${sc2} .pp-sent p{margin:0;font-family:var(--font-hand),"Comic Sans MS",cursive;font-weight:700;font-size:15.5px;line-height:1.5;color:rgba(22,22,19,.72);max-width:32ch;overflow-wrap:anywhere}
.${sc2} .pp-plane{width:56px;height:56px;border-radius:999px;border:2px solid ${INK};box-shadow:3px 3px 0 ${INK};display:grid;place-items:center;background:var(--ac);color:#fff}
.${sc2} .pp-plane svg{width:26px;height:26px}
.${sc2} .pp-dots{display:flex;gap:6px}
.${sc2} .pp-dots i{width:7px;height:7px;border-radius:50%;background:var(--ac);opacity:.25;animation:${sc2}dot 1.4s ease-in-out infinite}
.${sc2} .pp-dots i:nth-child(2){animation-delay:.15s}.${sc2} .pp-dots i:nth-child(3){animation-delay:.3s}
@keyframes ${sc2}dot{40%{opacity:1;transform:translateY(-3px)}}
.${sc2} .pp-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:6px}
.${sc2} .pp-btn{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;min-height:44px;font-size:14px;font-weight:600;padding:0 18px;border:2px solid ${INK};border-radius:6px;box-shadow:3px 3px 0 ${INK};transition:transform .15s ease,box-shadow .15s ease}
.${sc2} .pp-btn:hover{transform:translate(-1px,-1px);box-shadow:4px 4px 0 ${INK}}
.${sc2} .pp-btn:active{transform:translate(2px,2px);box-shadow:1px 1px 0 ${INK}}
.${sc2} .pp-btn.pp-solid{background:${INK};color:${PAPER};box-shadow:3px 3px 0 var(--ac)}
.${sc2} .pp-btn:focus-visible{outline:2px solid var(--ac);outline-offset:3px}
@media (prefers-reduced-motion: reduce){.${sc2} *{animation:none!important;transition:none!important}}
`;

  const plane = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="M2.5 11.5L21 3.5l-6 17-3.6-6.8z" />
      <path d="M11.4 13.7L21 3.5" />
    </svg>
  );

  return (
    <div ref={rootRef} className={cn(sc2, "w-full", className)} style={style}>
      {/* Raw text so the server and client render identical CSS (React escapes quotes in text children). */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="pp-slot">
        {phase !== "sent" ? (
          <form
            ref={cardRef}
            key={shake}
            className="pp-paper"
            data-hide={phase === "folding" ? "" : undefined}
            data-shake={shake ? "" : undefined}
            onSubmit={send}
            aria-label={"Letter to " + to}
            noValidate
          >
            <div className="pp-meta">
              TO · {to.toUpperCase()}
              <br />
              {date}
            </div>
            <div className="pp-stamp" aria-hidden>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M2 12.5L22 4l-6.5 17-4-7.5z" />
              </svg>
              AIR MAIL
            </div>
            <p className="pp-dear pp-ruled" style={{ marginTop: "max(1rem, calc(26% - 70px))" }}>
              Dear {to},
            </p>
            <textarea className="pp-msg pp-ruled" aria-label="Your message" placeholder={placeholder} value={data.message} onChange={(e) => setData({ ...data, message: e.target.value })} />
            <div className="pp-row">
              <input className="pp-in" aria-label="Your name" placeholder="Your name" value={data.name} onChange={(e) => setData({ ...data, name: e.target.value })} autoComplete="name" />
              <input className="pp-in" aria-label="Company or brand (optional)" placeholder="Company" value={data.company ?? ""} onChange={(e) => setData({ ...data, company: e.target.value })} autoComplete="organization" />
            </div>
            <div className="pp-row">
              <input className="pp-in" type="email" aria-label="Your email" placeholder="you@email.com" value={data.email} onChange={(e) => setData({ ...data, email: e.target.value })} autoComplete="email" />
            </div>
            {/* Honeypot: hidden from people, irresistible to bots. */}
            <input
              tabIndex={-1}
              autoComplete="off"
              aria-hidden
              name="website"
              value={data.website}
              onChange={(e) => setData({ ...data, website: e.target.value })}
              style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
            />
            <div className="pp-foot">
              <span className="pp-err" role="alert">
                {err}
              </span>
              <button type="submit" className="pp-send" disabled={phase === "folding"}>
                Fold &amp; send
                {plane}
              </button>
            </div>
          </form>
        ) : (
          <div className="pp-sent" role="status">
            {outcome.state === "pending" && (
              <>
                <div className="pp-dots" aria-hidden>
                  <i />
                  <i />
                  <i />
                </div>
                <h3>Almost there…</h3>
                <p>Your letter is on its way.</p>
              </>
            )}
            {outcome.state === "ok" && (
              <>
                <span className="pp-plane">{plane}</span>
                <h3>{sentTitle}</h3>
                <p>{sentText ? sentText(data) : <>{to} will read it soon and reply to {data.email}.</>}</p>
                <div className="pp-actions">
                  <button type="button" className="pp-btn" onClick={writeAnother}>
                    Write another
                  </button>
                </div>
              </>
            )}
            {outcome.state === "error" && (
              <>
                <h3>It didn&rsquo;t take off</h3>
                <p>{outcome.message} Your words are safe: send them by email, or try again.</p>
                <div className="pp-actions">
                  {fallbackHref && (
                    <a className="pp-btn pp-solid" href={fallbackHref(data)}>
                      Send by email
                    </a>
                  )}
                  <button type="button" className="pp-btn" onClick={tryAgain}>
                    Try again
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default PaperPlane;
