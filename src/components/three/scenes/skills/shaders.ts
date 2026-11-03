import * as THREE from "three";

/**
 * Shared GPU pieces for the network scenes (skill orbit and 404):
 *  - Ribbon: links as screen-space quads, so they keep an even pixel width at any depth, with
 *    packets of light running from the inner end to the outer end. One draw call for every link.
 *  - Billboard: textured discs that always face the camera, with a soft halo. One draw call.
 *  - Label: names at a fixed pixel size under each disc. One draw call.
 */

/** A unit quad as (t along the link, side across it). */
export function ribbonGeometry(count: number) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  g.instanceCount = count;
  const attr = (name: string, size: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a;
  };
  return { geometry: g, aA: attr("aA", 3), aB: attr("aB", 3), aSeed: attr("aSeed", 1), aState: attr("aState", 1), aStrength: attr("aStrength", 1) };
}

/** A unit quad from -1 to 1, for billboards and labels. */
export function quadGeometry(count: number, attrs: Record<string, number>) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  g.instanceCount = count;
  const out: Record<string, THREE.InstancedBufferAttribute> = {};
  for (const [name, size] of Object.entries(attrs)) {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(name, a);
    out[name] = a;
  }
  return { geometry: g, attrs: out };
}

export const RIBBON_VERT = /* glsl */ `
  attribute vec3 aA;
  attribute vec3 aB;
  attribute float aSeed;
  attribute float aState;
  attribute float aStrength;
  uniform vec2 uViewport;
  uniform float uHalf;
  varying float vT;
  varying float vAcross;
  varying float vLen;
  varying float vSeed;
  varying float vState;
  varying float vStrength;
  varying float vDepth;
  void main() {
    vec4 ca = projectionMatrix * modelViewMatrix * vec4(aA, 1.0);
    vec4 cb = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
    vec2 sa = ca.xy / ca.w * uViewport * 0.5;
    vec2 sb = cb.xy / cb.w * uViewport * 0.5;
    vec2 d = sb - sa;
    float len = max(length(d), 0.001);
    vec2 n = vec2(-d.y, d.x) / len;
    vec4 p = mix(ca, cb, position.x);
    p.xy += n * position.y * uHalf / (uViewport * 0.5) * p.w;
    vT = position.x;
    vAcross = position.y * uHalf;
    vLen = len;
    vSeed = aSeed;
    vState = aState;
    vStrength = aStrength;
    vDepth = p.w;
    gl_Position = p;
  }
`;

export const RIBBON_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uBase;
  uniform vec3 uAccent;
  uniform float uBaseAlpha;
  uniform float uPackets;
  uniform float uNear;
  uniform float uFar;
  varying float vT;
  varying float vAcross;
  varying float vLen;
  varying float vSeed;
  varying float vState;
  varying float vStrength;
  varying float vDepth;
  void main() {
    // vState: 0 dimmed, 1 resting, 2 lit
    float lit = clamp(vState - 1.0, 0.0, 1.0);
    float rest = clamp(vState, 0.0, 1.0);
    float a = abs(vAcross);
    float core = 0.45 + vStrength * 0.45 + lit * 0.75;
    float line = 1.0 - smoothstep(core, core + 1.0, a);

    // packets: a bright head with a fading tail, measured in pixels so long and short links match
    float speed = (0.16 + fract(vSeed * 7.13) * 0.12) * (1.0 + lit * 0.9);
    float head = fract(uTime * speed + vSeed);
    float d = (vT - head) * vLen;
    float tail = d < 0.0 ? exp(d / (22.0 + lit * 18.0)) : exp(-d * d / 5.0);
    float on = max(step(0.45, fract(vSeed * 3.71)), lit);
    float ends = smoothstep(0.0, 0.08, vT) * smoothstep(1.0, 0.92, vT);
    float glow = exp(-a * a / (3.2 + lit * 4.0));
    float packet = tail * glow * on * ends * uPackets * (0.95 + lit * 0.5) * (0.2 + rest * 0.8);

    float fog = mix(1.0, 0.45, smoothstep(uNear, uFar, vDepth));
    float baseA = uBaseAlpha * (0.55 + vStrength * 0.6) * (0.18 + rest * 0.82) * (1.0 + lit * 1.6);
    float alpha = (line * baseA + packet) * fog;
    vec3 col = mix(uBase, uAccent, clamp(lit * 0.85 + packet * 1.6, 0.0, 1.0));
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

export const CHIP_VERT = /* glsl */ `
  attribute vec3 aPos;
  attribute float aSize;
  attribute vec2 aCell;
  attribute vec3 aColor;
  attribute float aState;
  uniform float uHalo;
  varying vec2 vUv;
  varying vec2 vCell;
  varying vec3 vColor;
  varying float vState;
  varying float vDepth;
  void main() {
    vec4 mv = modelViewMatrix * vec4(aPos, 1.0);
    float grow = 1.0 + 0.16 * clamp(aState - 2.0, 0.0, 1.0) + 0.05 * clamp(aState - 1.0, 0.0, 1.0);
    mv.xy += position.xy * aSize * grow * uHalo;
    vUv = position.xy * uHalo;
    vCell = aCell;
    vColor = aColor;
    vState = aState;
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const CHIP_FRAG = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uCellSize;
  uniform float uChipFill;
  uniform float uHalo;
  uniform float uGlow;
  uniform float uTime;
  uniform float uNear;
  uniform float uFar;
  uniform vec3 uShadow;
  varying vec2 vUv;
  varying vec2 vCell;
  varying vec3 vColor;
  varying float vState;
  varying float vDepth;
  void main() {
    float r = length(vUv);
    vec4 chip = vec4(0.0);
    if (r < 1.12) {
      vec2 local = 0.5 + vUv * 0.5 * uChipFill;
      chip = texture2D(uAtlas, vCell + local * uCellSize);
    }
    float rest = clamp(vState, 0.0, 1.0);
    float lit = clamp(vState - 1.0, 0.0, 2.0);
    float focus = clamp(vState - 2.0, 0.0, 1.0);

    // soft halo in the category colour, stronger when lit
    float halo = exp(-pow(max(r - 0.92, 0.0) * 2.6, 2.0)) * (1.0 - smoothstep(uHalo * 0.82, uHalo, r));
    float haloA = halo * uGlow * (0.35 + lit * 0.45);
    // a ring that breathes around the active skill
    float ringR = 1.26 + 0.04 * sin(uTime * 3.0);
    float ring = (1.0 - smoothstep(0.0, 0.07, abs(r - ringR))) * focus;

    vec3 col = mix(vColor, chip.rgb, chip.a);
    float a = chip.a + haloA * (1.0 - chip.a);
    col = mix(col, vColor, ring * (1.0 - chip.a));
    a = max(a, ring * 0.9);

    float fog = mix(1.0, 0.5, smoothstep(uNear, uFar, vDepth));
    float dim = mix(0.14, 1.0, rest);
    // dimmed skills also lose colour, so the lit ones read first
    float grey = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(mix(vec3(grey), uShadow, 0.35), col, rest);
    gl_FragColor = vec4(col, a * fog * dim);
    #include <colorspace_fragment>
  }
`;

export const LABEL_VERT = /* glsl */ `
  attribute vec3 aPos;
  attribute vec4 aUV;
  attribute vec2 aHalf;
  attribute float aRadius;
  attribute float aAlpha;
  uniform vec2 uViewport;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    vec4 c = projectionMatrix * modelViewMatrix * vec4(aPos, 1.0);
    float rPx = aRadius * projectionMatrix[1][1] / c.w * uViewport.y * 0.5;
    vec2 off = vec2(position.x * aHalf.x, position.y * aHalf.y - rPx - aHalf.y + 2.0);
    c.xy += off / (uViewport * 0.5) * c.w;
    vUv = mix(aUV.xy, aUV.zw, position.xy * 0.5 + 0.5);
    vAlpha = aAlpha;
    gl_Position = c;
  }
`;

export const LABEL_FRAG = /* glsl */ `
  uniform sampler2D uLabels;
  uniform vec3 uText;
  uniform vec3 uHaloColor;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    vec4 m = texture2D(uLabels, vUv);
    float a = clamp(m.r + m.g, 0.0, 1.0);
    if (a * vAlpha < 0.01) discard;
    vec3 col = mix(uHaloColor, uText, m.r / max(m.r + m.g, 0.001));
    gl_FragColor = vec4(col, a * vAlpha * mix(0.9, 1.0, m.r));
    #include <colorspace_fragment>
  }
`;
