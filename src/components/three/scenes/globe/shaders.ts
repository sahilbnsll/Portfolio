/* GLSL for the contact globe. Every colour and strength comes in as a uniform so the theme can change it. */

export const DOTS_VERT = /* glsl */ `
  attribute float aLand;
  uniform float uHalfH;
  uniform float uDot;
  uniform vec3 uHome;
  varying float vLand;
  varying float vAlpha;
  varying float vNear;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * position);
    float facing = dot(n, normalize(-mv.xyz));
    vLand = aLand;
    vAlpha = smoothstep(0.0, 0.5, facing);
    vNear = smoothstep(0.42, 0.0, distance(position, uHome)) * aLand;
    float s = uDot * mix(0.6, 1.0, aLand) * mix(0.55, 1.0, smoothstep(0.0, 0.7, facing));
    gl_PointSize = max(1.0, s * projectionMatrix[1][1] * uHalfH / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

export const DOTS_FRAG = /* glsl */ `
  uniform vec3 uLand;
  uniform vec3 uSea;
  uniform vec3 uHot;
  uniform float uLandA;
  uniform float uSeaA;
  varying float vLand;
  varying float vAlpha;
  varying float vNear;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.28, r);
    if (a <= 0.0 || vAlpha <= 0.0) discard;
    vec3 col = mix(mix(uSea, uLand, vLand), uHot, vNear);
    gl_FragColor = vec4(col, a * vAlpha * mix(uSeaA, uLandA, vLand) * (1.0 + vNear * 0.4));
  }
`;

export const BODY_VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

// The globe's surface: a soft light from the upper left and a fresnel rim in the accent colour.
export const BODY_FRAG = /* glsl */ `
  uniform vec3 uBody;
  uniform vec3 uRim;
  uniform float uBodyA;
  uniform float uRimA;
  uniform float uShade;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    float fres = pow(1.0 - max(dot(vN, vV), 0.0), 2.6);
    float light = dot(vN, normalize(vec3(-0.45, 0.55, 0.7))) * 0.5 + 0.5;
    vec3 col = uBody + (light - 0.55) * uShade;
    col = mix(col, uRim, fres * uRimA);
    gl_FragColor = vec4(col, uBodyA);
  }
`;

export const HALO_VERT = /* glsl */ `
  varying vec3 vPos;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vPos = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

// Atmosphere: how close each view ray passes to the globe, so the glow starts right at the edge and
// fades outward (a fresnel falloff that stays correct in perspective).
export const HALO_FRAG = /* glsl */ `
  uniform vec3 uCenter;
  uniform vec3 uGlow;
  uniform float uGlowA;
  uniform float uSpread;
  varying vec3 vPos;
  void main() {
    vec3 rd = normalize(vPos);
    float d = length(uCenter - rd * dot(uCenter, rd));
    float g = 1.0 - smoothstep(1.0, 1.0 + uSpread, d);
    g = pow(g, 2.2) * smoothstep(0.985, 1.004, d);
    gl_FragColor = vec4(uGlow, g * uGlowA);
  }
`;

export const ARC_VERT = /* glsl */ `
  attribute float aSeed;
  varying float vT;
  varying float vSeed;
  varying float vFade;
  void main() {
    vT = uv.x;
    vSeed = aSeed;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // fade where the arc passes over the edge, so it never loops out past the globe's outline
    vFade = smoothstep(0.04, 0.35, dot(normalize(normalMatrix * position), normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`;

// A dim line along each arc with a bright head and a fading tail travelling outward from home.
export const ARC_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uMotion;
  uniform float uReveal;
  uniform float uBaseA;
  uniform vec3 uColor;
  uniform vec3 uHead;
  varying float vT;
  varying float vSeed;
  varying float vFade;
  void main() {
    if (vT > uReveal || vFade <= 0.0) discard;
    float h = fract(uTime * 0.16 + vSeed) * 1.5 - 0.15;
    float d = h - vT;
    float tail = d >= 0.0 ? exp(-d * 6.0) : 0.0;
    float head = exp(-d * d * 1400.0);
    float ends = smoothstep(0.0, 0.05, vT) * smoothstep(1.0, 0.94, vT);
    float a = (uBaseA + (tail * 0.8 + head) * uMotion) * ends;
    gl_FragColor = vec4(mix(uColor, uHead, clamp(head * uMotion, 0.0, 1.0)), a * vFade);
  }
`;

export const MARK_VERT = /* glsl */ `
  attribute float aKind;
  attribute float aSeed;
  varying vec2 vUv;
  varying float vKind;
  varying float vSeed;
  varying float vFade;
  void main() {
    vUv = uv;
    vKind = aKind;
    vSeed = aSeed;
    vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec3 n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0));
    vFade = smoothstep(0.0, 0.35, dot(n, normalize(-c.xyz)));
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

// Home: a bright core, a soft glow and two rings pulsing out. Remote ends: a small dot that flashes
// a ring when an arc's head arrives.
export const MARK_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uMotion;
  uniform float uReveal;
  uniform vec3 uColor;
  uniform vec3 uCore;
  uniform float uGlowA;
  varying vec2 vUv;
  varying float vKind;
  varying float vSeed;
  varying float vFade;
  float ring(float r, float at, float w) { return smoothstep(w, 0.0, abs(r - at)); }
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    float a;
    float coreA;
    if (vKind > 0.5) {
      coreA = smoothstep(0.15, 0.09, r);
      float glow = exp(-r * r * 9.0) * uGlowA;
      float rings = 0.0;
      if (uMotion > 0.5) {
        for (int i = 0; i < 2; i++) {
          float p = fract(uTime * 0.42 + float(i) * 0.5);
          rings += ring(r, 0.14 + p * 0.82, 0.05) * pow(1.0 - p, 1.5);
        }
      } else {
        rings = ring(r, 0.5, 0.04) * 0.5;
      }
      a = coreA + glow + rings * 0.9;
    } else {
      float h = fract(uTime * 0.16 + vSeed) * 1.5 - 0.15;
      float p = clamp((h - 1.0) / 0.32, 0.0, 1.0);
      float hit = step(1.0, h) * uMotion;
      coreA = smoothstep(0.3, 0.18, r);
      a = coreA * (0.7 + 0.3 * hit * (1.0 - p)) + ring(r, 0.25 + p * 0.7, 0.08) * (1.0 - p) * hit;
      a *= step(0.999, uReveal);
    }
    if (a <= 0.003) discard;
    gl_FragColor = vec4(mix(uColor, uCore, coreA), min(a, 1.0) * vFade);
  }
`;
