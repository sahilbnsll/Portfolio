import * as THREE from "three";

/**
 * The carousel panel: a case-study cover on a slightly curved card with rounded corners, a soft
 * drop shadow behind it and a faded reflection on the floor below. Each cover gets one material;
 * the shadow, the card and the reflection are different geometries drawn with that same material
 * (a per-vertex "kind" tells the shader which part it is drawing).
 */

export const PANEL_W = 3.2;
export const PANEL_H = 1.8; // 16:9, like the cards in the grid
export const CORNER = 0.11;
/** Gap between the card's bottom edge and the top of its reflection. */
export const FLOOR_GAP = 0.05;

const KIND_SHADOW = 0;
const KIND_REFLECTION = 1;
const KIND_CARD = 2;

const VERT = /* glsl */ `
  attribute float aKind;
  attribute vec2 aLocal;
  varying vec2 vUv;
  varying vec2 vLocal;
  varying float vKind;
  void main() {
    vUv = uv;
    vLocal = aLocal;
    vKind = aKind;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D map;
  uniform float uTexAspect;
  uniform float uOpacity;
  uniform float uDim;
  uniform float uBias;
  uniform float uHover;
  uniform vec2 uPointer;
  uniform vec3 uBg;
  uniform vec3 uRim;
  uniform float uRimA;
  uniform float uShadowA;
  uniform float uReflectA;
  varying vec2 vUv;
  varying vec2 vLocal;
  varying float vKind;

  const vec2 HALF = vec2(${(PANEL_W / 2).toFixed(4)}, ${(PANEL_H / 2).toFixed(4)});
  const float CORNER = ${CORNER.toFixed(4)};

  float roundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  // object-fit: cover, anchored to the top of the picture (as the grid cards do)
  vec2 cover(vec2 uv) {
    float panel = HALF.x / HALF.y;
    if (uTexAspect > panel) uv.x = 0.5 + (uv.x - 0.5) * panel / uTexAspect;
    else uv.y = 1.0 - (1.0 - uv.y) * uTexAspect / panel;
    return uv;
  }

  vec3 picture(vec2 uv) {
    vec3 c = texture2D(map, cover(uv), uBias).rgb;
    // panels away from the front lose colour and sink into the page
    float g = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(c, vec3(g), uDim * 0.55);
    return mix(c, uBg, uDim * 0.42);
  }

  void main() {
    vec4 outColor;
    if (vKind < 0.5) {
      // soft shadow, a little below the card
      float d = roundBox(vLocal - vec2(0.0, -0.09), HALF * vec2(0.97, 0.95), CORNER + 0.1);
      float a = 1.0 - smoothstep(-0.32, 0.42, d);
      outColor = vec4(0.0, 0.0, 0.0, a * a * uShadowA * uOpacity);
    } else {
      float d = roundBox(vLocal, HALF, CORNER);
      float aa = max(fwidth(d), 1e-4);
      float mask = 1.0 - smoothstep(-aa, aa, d);
      vec3 col = picture(vUv);
      if (vKind < 1.5) {
        // reflection: strongest at the floor line, gone a third of the way down
        float fade = 1.0 - smoothstep(0.0, 0.42, vUv.y);
        outColor = vec4(mix(col, uBg, 0.3), mask * fade * fade * uReflectA * uOpacity);
      } else {
        // light that follows the pointer, a faint sheen from the top, and a hairline rim
        float glow = smoothstep(1.7, 0.0, length(vLocal - uPointer)) * uHover;
        col += glow * 0.09;
        col += smoothstep(0.55, 1.0, vUv.y) * 0.025 * (1.0 - uDim);
        float rim = 1.0 - smoothstep(0.0, aa * 1.6, -d);
        col = mix(col, uRim, rim * uRimA);
        outColor = vec4(col, mask * uOpacity);
      }
    }
    gl_FragColor = outColor;
    #include <colorspace_fragment>
  }
`;

/** Colours and strengths shared by every panel, updated when the theme changes. */
export type ThemeUniforms = {
  uBg: { value: THREE.Color };
  /** the accent, for the floor glow (not used by the panels) */
  uAccent: { value: THREE.Color };
  uSpotA: { value: number };
  uRim: { value: THREE.Color };
  uRimA: { value: number };
  uShadowA: { value: number };
  uReflectA: { value: number };
};

export function makeThemeUniforms(): ThemeUniforms {
  return {
    uBg: { value: new THREE.Color("#111") },
    uAccent: { value: new THREE.Color("#2e6f40") },
    uSpotA: { value: 0.3 },
    uRim: { value: new THREE.Color("#fff") },
    uRimA: { value: 0.2 },
    uShadowA: { value: 0.3 },
    uReflectA: { value: 0.22 },
  };
}

export type PanelMaterial = THREE.ShaderMaterial & {
  uniforms: ThemeUniforms & {
    map: { value: THREE.Texture };
    uTexAspect: { value: number };
    uOpacity: { value: number };
    uDim: { value: number };
    uBias: { value: number };
    uHover: { value: number };
    uPointer: { value: THREE.Vector2 };
  };
};

export function makePanelMaterial(map: THREE.Texture, theme: ThemeUniforms): PanelMaterial {
  const img = map.image as { width?: number; height?: number } | undefined;
  const aspect = img?.width && img?.height ? img.width / img.height : 16 / 9;
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...theme,
      map: { value: map },
      uTexAspect: { value: aspect },
      uOpacity: { value: 1 },
      uDim: { value: 0 },
      uBias: { value: 0 },
      uHover: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    },
  }) as PanelMaterial;
}

type Quad = {
  w: number;
  h: number;
  /** centre of the quad in the panel's own plane */
  cx: number;
  cy: number;
  z: number;
  kind: number;
  /** uv.y runs top to bottom (the reflection) instead of bottom to top */
  mirror?: boolean;
  /** where the panel's centre sits relative to this quad, for the corner maths */
  localY?: (v: number) => number;
};

/**
 * Builds quads bent around a vertical axis `radius` behind them, so the cards follow the ring.
 * `aLocal` is the point in the flat card's coordinates (centre 0,0), used for corners and light.
 */
function bentQuads(quads: Quad[], radius: number, seg: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  const local: number[] = [];
  const kind: number[] = [];
  const index: number[] = [];
  for (const q of quads) {
    const base = pos.length / 3;
    for (let row = 0; row <= 1; row++) {
      for (let i = 0; i <= seg; i++) {
        const u = i / seg;
        const x = q.cx - q.w / 2 + u * q.w;
        const y = q.cy + (row === 0 ? -q.h / 2 : q.h / 2);
        const a = x / radius;
        pos.push(Math.sin(a) * radius, y, q.z + Math.cos(a) * radius - radius);
        const v = q.mirror ? 1 - row : row;
        uv.push(u, v);
        local.push(x, q.localY ? q.localY(v) : y);
        kind.push(q.kind);
      }
    }
    for (let i = 0; i < seg; i++) {
      const a = base + i;
      const b = base + i + 1;
      const c = base + seg + 1 + i;
      const d = base + seg + 2 + i;
      index.push(a, b, d, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aLocal", new THREE.Float32BufferAttribute(local, 2));
  g.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 1));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}

/**
 * The card (with its shadow drawn first, behind it) centred on 0,0, and the reflection hanging
 * below a floor at y = 0 (the card's bottom edge rests on the floor when lifted by PANEL_H / 2).
 */
export function makePanelGeometries(radius: number) {
  const pad = 0.5;
  const card = bentQuads(
    [
      { w: PANEL_W + pad * 2, h: PANEL_H + pad * 2, cx: 0, cy: 0, z: -0.04, kind: KIND_SHADOW },
      { w: PANEL_W, h: PANEL_H, cx: 0, cy: 0, z: 0, kind: KIND_CARD },
    ],
    radius,
    24,
  );
  const reflection = bentQuads(
    [
      {
        w: PANEL_W,
        h: PANEL_H,
        cx: 0,
        cy: -FLOOR_GAP - PANEL_H / 2,
        z: 0,
        kind: KIND_REFLECTION,
        mirror: true,
        // the reflection is the card upside down: its top row is the card's bottom edge
        localY: (v) => -PANEL_H / 2 + v * PANEL_H,
      },
    ],
    radius,
    24,
  );
  return { card, reflection };
}

/** A soft pool of the accent colour on the floor under the front panel. */
export function makeSpotMaterial(color: THREE.Color) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uColor: { value: color }, uAlpha: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha;
      varying vec2 vUv;
      void main() {
        float r = length((vUv - 0.5) * vec2(1.0, 1.9));
        float a = smoothstep(0.5, 0.0, r);
        gl_FragColor = vec4(uColor, a * a * uAlpha);
        #include <colorspace_fragment>
      }
    `,
  });
}
