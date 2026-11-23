"use client";

import * as React from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { isDarkTheme, themeColor } from "./gl-store";
import { journey } from "./journey/journey-store";
import { HERO_STATION, currentStation, type Station } from "./journey/stations";

/**
 * The site's living background: an infrastructure mesh of nodes and links drifting in depth, with
 * packets of light travelling along the links. Two draw calls (points, line segments), all motion
 * in the shaders. It thins out over the reading column so text always sits on calm ground, follows
 * the scroll with a slow parallax and leans a touch toward the pointer.
 */

const VERT_LINES = /* glsl */ `
  attribute float aT;
  attribute float aSeed;
  varying float vT;
  varying float vSeed;
  varying float vDepth;
  void main() {
    vT = aT;
    vSeed = aSeed;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG_LINES = /* glsl */ `
  uniform float uTime;
  uniform float uFade;
  uniform vec3 uBase;
  uniform vec3 uAccent;
  uniform float uBaseAlpha;
  uniform vec2 uResolution;
  uniform float uDensity;
  uniform vec3 uPulse; // origin x, origin y (0..1, y up), progress (0..1, or -1 when idle)
  varying float vT;
  varying float vSeed;
  varying float vDepth;
  void main() {
    // a packet runs along each link now and then; seeds keep them out of step
    float speed = 0.08 + fract(vSeed * 7.13) * 0.1;
    float head = fract(uTime * speed + vSeed);
    float d = vT - head;
    float pulse = exp(-d * d * 260.0) * step(0.55, fract(vSeed * 3.71));
    // calmer over the reading column, fuller toward the edges
    float x = gl_FragCoord.x / uResolution.x;
    float side = mix(0.22, 1.0, smoothstep(0.18, 0.44, abs(x - 0.5)));
    float fog = smoothstep(26.0, 8.0, vDepth);
    // a ring of light spreading out from the theme switch
    vec2 uv = gl_FragCoord.xy / uResolution;
    float ring = 0.0;
    if (uPulse.z >= 0.0) {
      float d = distance(uv * vec2(uResolution.x / uResolution.y, 1.0), uPulse.xy * vec2(uResolution.x / uResolution.y, 1.0));
      float r = uPulse.z * 2.2;
      ring = exp(-pow((d - r) * 5.0, 2.0)) * (1.0 - uPulse.z);
    }
    float a = (uBaseAlpha + pulse * 1.1 + ring * 0.9) * side * fog * uFade * uDensity;
    gl_FragColor = vec4(mix(uBase, uAccent, clamp(pulse * 1.4 + ring, 0.0, 1.0)), a);
  }
`;

const VERT_POINTS = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixel;
  varying float vSeed;
  varying float vDepth;
  void main() {
    vSeed = aSeed;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + aSeed) + aSeed * 40.0);
    gl_PointSize = (2.8 + aSeed * 3.4) * twinkle * uPixel * (14.0 / vDepth);
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG_POINTS = /* glsl */ `
  uniform float uFade;
  uniform vec3 uBase;
  uniform vec3 uAccent;
  uniform float uNodeAlpha;
  uniform vec2 uResolution;
  uniform float uDensity;
  uniform vec3 uPulse;
  uniform vec3 uPointer; // x, y (0..1, y up), strength
  varying float vSeed;
  varying float vDepth;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float core = smoothstep(0.5, 0.0, r);
    float x = gl_FragCoord.x / uResolution.x;
    float side = mix(0.25, 1.0, smoothstep(0.18, 0.44, abs(x - 0.5)));
    float fog = smoothstep(26.0, 8.0, vDepth);
    vec2 uv = gl_FragCoord.xy / uResolution;
    float asp = uResolution.x / uResolution.y;
    float ring = 0.0;
    if (uPulse.z >= 0.0) {
      float d = distance(uv * vec2(asp, 1.0), uPulse.xy * vec2(asp, 1.0));
      ring = exp(-pow((d - uPulse.z * 2.2) * 5.0, 2.0)) * (1.0 - uPulse.z);
    }
    // nodes near the pointer glow
    float near = exp(-pow(distance(uv * vec2(asp, 1.0), uPointer.xy * vec2(asp, 1.0)) * 5.5, 2.0)) * uPointer.z;
    vec3 col = mix(uBase, uAccent, clamp(step(0.7, vSeed) + ring + near, 0.0, 1.0));
    gl_FragColor = vec4(col, core * (uNodeAlpha + near * 0.5 + ring * 0.6) * side * fog * uFade * uDensity);
  }
`;

/** Deterministic pseudo-random numbers, so every visit draws the same mesh. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Builds the mesh: nodes scattered through a tall slab, each linked to its nearest neighbours. */
function buildField(count: number) {
  const r = rng(24);
  const W = 30;
  const TOP = 6;
  const BOTTOM = -64;
  const nodes: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    nodes.push(new THREE.Vector3((r() - 0.5) * W, BOTTOM + r() * (TOP - BOTTOM), -2 - r() * 14));
  }
  const pairs: [number, number][] = [];
  const seen = new Set<string>();
  for (let i = 0; i < nodes.length; i++) {
    const near = nodes
      .map((p, j) => ({ j, d: p.distanceTo(nodes[i]) }))
      .filter((n) => n.j !== i && n.d < 6.5)
      .sort((a, b) => a.d - b.d)
      .slice(0, 3);
    for (const { j } of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        pairs.push([i, j]);
      }
    }
  }

  const pointPos = new Float32Array(nodes.length * 3);
  const pointSeed = new Float32Array(nodes.length);
  nodes.forEach((p, i) => {
    pointPos.set([p.x, p.y, p.z], i * 3);
    pointSeed[i] = r();
  });

  const linePos = new Float32Array(pairs.length * 6);
  const lineT = new Float32Array(pairs.length * 2);
  const lineSeed = new Float32Array(pairs.length * 2);
  pairs.forEach(([a, b], k) => {
    const pa = nodes[a];
    const pb = nodes[b];
    linePos.set([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z], k * 6);
    lineT.set([0, 1], k * 2);
    const s = r();
    lineSeed.set([s, s], k * 2);
  });

  const points = new THREE.BufferGeometry();
  points.setAttribute("position", new THREE.BufferAttribute(pointPos, 3));
  points.setAttribute("aSeed", new THREE.BufferAttribute(pointSeed, 1));
  const lines = new THREE.BufferGeometry();
  lines.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
  lines.setAttribute("aT", new THREE.BufferAttribute(lineT, 1));
  lines.setAttribute("aSeed", new THREE.BufferAttribute(lineSeed, 1));
  return { points, lines, span: TOP - BOTTOM };
}

export default function NetworkField({ count, animate, path = "/" }: { count: number; animate: boolean; path?: string }) {
  const { size, gl, camera } = useThree();
  const field = React.useMemo(() => buildField(count), [count]);
  const group = React.useRef<THREE.Group>(null);

  const uniforms = React.useMemo(
    () => ({
      uTime: { value: 0 },
      uFade: { value: 0 },
      uBase: { value: new THREE.Color("#888") },
      uAccent: { value: new THREE.Color("#2e6f40") },
      uBaseAlpha: { value: 0.12 },
      uNodeAlpha: { value: 0.5 },
      uPixel: { value: 1 },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uDensity: { value: 1 },
      uPulse: { value: new THREE.Vector3(0.94, 0.96, -1) },
      uPointer: { value: new THREE.Vector3(0.5, 0.5, 0) },
    }),
    [],
  );
  // The theme accent, before a station shifts its hue
  const accentBase = React.useRef(new THREE.Color("#2e6f40"));
  const st = React.useRef({ x: 0, y: 0, z: 0, roll: 0, density: 1, dh: 0, ds: 0, dl: 0 });
  const stationEvery = React.useRef(0);
  const targetStation = React.useRef<Station>(HERO_STATION);
  const firstApply = React.useRef(true);

  // Theme colours, re-read whenever the theme switches.
  React.useEffect(() => {
    const apply = () => {
      const dark = isDarkTheme();
      uniforms.uBase.value.setStyle(themeColor("--foreground", dark ? "#eee" : "#222"));
      accentBase.current.setStyle(themeColor("--primary", "#2e6f40"));
      uniforms.uAccent.value.copy(accentBase.current);
      if (!firstApply.current) journey.pulse(); // a theme switch: light spreads from the switch
      firstApply.current = false;
      uniforms.uBaseAlpha.value = dark ? 0.2 : 0.16;
      uniforms.uNodeAlpha.value = dark ? 0.85 : 0.7;
    };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, [uniforms]);

  React.useEffect(() => {
    uniforms.uResolution.value.set(size.width * gl.getPixelRatio(), size.height * gl.getPixelRatio());
    uniforms.uPixel.value = gl.getPixelRatio();
  }, [size, gl, uniforms]);

  React.useEffect(() => () => {
    field.points.dispose();
    field.lines.dispose();
  }, [field]);

  // Pointer, eased (mouse only; nothing to follow on touch).
  const pointer = React.useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  React.useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // How far the page scrolls, measured when its size changes rather than every frame (reading the
  // document's height in a frame can force a layout of the whole page mid-scroll).
  const scrollRoom = React.useRef(1);
  React.useEffect(() => {
    const measure = () => (scrollRoom.current = Math.max(1, document.documentElement.scrollHeight - window.innerHeight));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useFrame((_, delta) => {
    // Reduced motion: one still frame (the layer renders on demand), no parallax, no drift.
    if (!animate) {
      uniforms.uFade.value = 1;
      return;
    }
    const dt = Math.min(delta, 0.05);
    uniforms.uFade.value = Math.min(1, uniforms.uFade.value + dt * 0.8);
    uniforms.uTime.value += dt;
    const p = pointer.current;
    const now = performance.now();
    // Pulse of light from the theme switch
    const pt = (now - journey.pulseAt) / 1400;
    uniforms.uPulse.value.set(journey.pulseX, 1 - journey.pulseY, pt >= 0 && pt < 1 ? pt : -1);
    // Nodes near the pointer glow (mouse only)
    uniforms.uPointer.value.set((p.x + 1) / 2, 1 - (p.y + 1) / 2, journey.pointerOn || Math.abs(p.tx) + Math.abs(p.ty) > 0 ? 1 : 0);
    // Stations: the world shifts as the visitor travels the page (read about every 6th frame)
    if (++stationEvery.current % 6 === 1) targetStation.current = currentStation(path);
    const ts = targetStation.current;
    const k = 1 - Math.exp(-dt * 2.2);
    const s = st.current;
    s.x += (ts.x - s.x) * k;
    s.y += (ts.y - s.y) * k;
    s.z += (ts.z - s.z) * k;
    s.roll += (ts.roll - s.roll) * k;
    s.density += (ts.density - s.density) * k;
    s.dh += (ts.dh - s.dh) * k;
    s.ds += (ts.ds - s.ds) * k;
    s.dl += (ts.dl - s.dl) * k;
    uniforms.uDensity.value = s.density;
    uniforms.uAccent.value.copy(accentBase.current).offsetHSL(s.dh, s.ds, s.dl);
    // A page change: a short push forward through the field, with a little roll
    const ft = (now - journey.flightAt) / 650;
    const bell = ft >= 0 && ft < 1 ? Math.sin(Math.PI * ft) : 0;
    p.x += (p.tx - p.x) * Math.min(1, dt * 2.5);
    p.y += (p.ty - p.y) * Math.min(1, dt * 2.5);
    // Scroll parallax: the whole page maps onto most of the slab, travelled more slowly than the page.
    const progress = Math.min(1, window.scrollY / scrollRoom.current);
    const targetY = -progress * (field.span - 14);
    const g = group.current;
    if (g) {
      g.position.y += (-targetY - g.position.y) * Math.min(1, dt * 4);
      g.rotation.y = p.x * 0.06 + Math.sin(uniforms.uTime.value * 0.05) * 0.04;
      g.rotation.x = p.y * 0.04;
    }
    camera.position.set(p.x * 0.6 + s.x, s.y, 10 + s.z - bell * 3.4);
    camera.lookAt(0, 0, -8);
    camera.rotateZ(s.roll + journey.flightDir * bell * 0.05);
  });

  return (
    <group ref={group}>
      <lineSegments geometry={field.lines} frustumCulled={false}>
        <shaderMaterial
          vertexShader={VERT_LINES}
          fragmentShader={FRAG_LINES}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </lineSegments>
      <points geometry={field.points} frustumCulled={false}>
        <shaderMaterial
          vertexShader={VERT_POINTS}
          fragmentShader={FRAG_POINTS}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </points>
    </group>
  );
}
