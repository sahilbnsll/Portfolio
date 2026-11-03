"use client";

import * as React from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { Scene3D, useSceneSlot } from "@/components/three/Scene3D";
import { isDarkTheme, themeColor, useGL } from "@/components/three/gl-store";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { CAT_COLOR } from "@/lib/skill-graph";
import { RIBBON_FRAG, RIBBON_VERT, ribbonGeometry } from "./skills/shaders";

/**
 * "Packet lost": two small networks whose bridge has snapped. Packets set off from the left, run
 * to the broken end and drop into the gap; the far side drifts, greyed out and out of reach.
 * Drag to turn it a little. With reduced motion it is a still picture.
 */
export default function NotFoundScene({ className }: { className?: string }) {
  return (
    <Scene3D
      label="A network link snapped in two, with packets falling into the gap."
      className={className}
      fallback={<StillPicture />}
    >
      <PacketLost />
    </Scene3D>
  );
}

/** The same picture, flat, for the server render and devices without WebGL. */
function StillPicture() {
  const left: [number, number][] = [[120, 92], [80, 50], [62, 130], [30, 80], [96, 160], [40, 26]];
  const right: [number, number][] = [[360, 92], [400, 54], [414, 134], [452, 86], [380, 160]];
  const link = (a: [number, number], b: [number, number], k: string, cls: string) => (
    <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={cls} strokeWidth={1.5} />
  );
  return (
    <svg viewBox="0 0 480 190" className="h-full w-full" aria-hidden="true">
      <g className="stroke-muted-foreground/40">
        {[[1, 0], [2, 0], [4, 0], [3, 1], [3, 2], [5, 1], [5, 3], [4, 2]].map(([a, b], i) =>
          link(left[a], left[b], `l${i}`, ""),
        )}
      </g>
      <g className="stroke-muted-foreground/20" strokeDasharray="4 5">
        {[[1, 0], [2, 0], [4, 0], [3, 1], [3, 2], [4, 2]].map(([a, b], i) => link(right[a], right[b], `r${i}`, ""))}
      </g>
      {link(left[0], [218, 98], "bl", "stroke-primary")}
      {link(right[0], [266, 86], "br", "stroke-muted-foreground/40")}
      <circle cx={232} cy={128} r={3.5} className="fill-primary/60" />
      <circle cx={238} cy={156} r={2.5} className="fill-primary/30" />
      {left.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 0 ? 9 : 6} className="fill-card stroke-primary" strokeWidth={2.5} />
      ))}
      {right.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 0 ? 9 : 6} className="fill-card stroke-muted-foreground/40" strokeWidth={2.5} />
      ))}
    </svg>
  );
}

// ── The scene ─────────────────────────────────────────────────────────────────────────

type V3 = [number, number, number];
const LEFT: V3[] = [
  [-1.55, 0, 0],
  [-3.0, 1.05, 0.45],
  [-3.35, -0.85, -0.35],
  [-4.65, 0.25, 0.15],
  [-2.35, -1.45, 0.65],
  [-4.25, 1.55, -0.6],
  [-2.15, 1.6, -0.45],
];
const LEFT_LINKS: [number, number][] = [[0, 1], [0, 2], [0, 4], [0, 6], [1, 3], [2, 3], [1, 5], [3, 5], [1, 6], [2, 4]];
const RIGHT: V3[] = [
  [1.55, 0, 0],
  [3.05, 0.95, -0.3],
  [3.3, -1.0, 0.45],
  [4.55, 0.2, -0.2],
  [2.5, -1.55, -0.5],
  [4.15, 1.55, 0.5],
];
const RIGHT_LINKS: [number, number][] = [[0, 1], [0, 2], [0, 4], [1, 3], [2, 3], [1, 5], [3, 5], [2, 4]];
// leaves the packets set off from, each with its route to the gateway
const SOURCES = [3, 5, 2, 4, 6, 1];

const PACKETS = 6;
const SPARKS = 40;
const NODES = LEFT.length + RIGHT.length;
const POINTS = NODES + PACKETS + SPARKS;
const LINKS = LEFT_LINKS.length + RIGHT_LINKS.length + 2;

const POINT_VERT = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aAlpha;
  attribute float aKind;
  uniform float uPixel;
  uniform float uScale;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixel * uScale * (9.5 / -mv.z);
    vColor = aColor;
    vAlpha = aAlpha;
    vKind = aKind;
    gl_Position = projectionMatrix * mv;
  }
`;

const POINT_FRAG = /* glsl */ `
  uniform vec3 uCard;
  uniform float uGlow;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    vec3 col;
    float a;
    if (vKind < 0.5) {
      // node: card-coloured disc, category ring, a bright core and a soft halo
      float fill = 1.0 - smoothstep(0.46, 0.5, r);
      float ring = smoothstep(0.42, 0.46, r) * (1.0 - smoothstep(0.58, 0.62, r));
      float core = 1.0 - smoothstep(0.15, 0.19, r);
      float halo = exp(-pow(max(r - 0.6, 0.0) * 4.5, 2.0)) * (1.0 - smoothstep(0.85, 1.0, r)) * uGlow;
      col = mix(uCard, vColor, max(ring, core));
      a = max(max(fill, ring), halo * 0.55);
    } else {
      // packet or spark: a glowing dot
      float core = 1.0 - smoothstep(0.18, 0.3, r);
      a = max(core, exp(-r * r * 5.0) * 0.6);
      col = mix(vColor, vec3(1.0), core * 0.35);
    }
    gl_FragColor = vec4(col, a * vAlpha);
    #include <colorspace_fragment>
  }
`;

function rand(i: number) {
  const x = Math.sin(i * 91.7 + 17.3) * 43758.5453;
  return x - Math.floor(x);
}

function PacketLost() {
  const slot = useSceneSlot();
  const { tier } = useGL();
  const reduced = usePrefersReducedMotion();
  const group = React.useRef<THREE.Group>(null);

  const parts = React.useMemo(() => {
    const ribbon = ribbonGeometry(LINKS);
    for (let k = 0; k < LINKS; k++) {
      ribbon.aSeed.setX(k, rand(k));
      ribbon.aStrength.setX(k, 0.9);
    }
    const points = new THREE.BufferGeometry();
    const attr = (name: string, size: number) => {
      const a = new THREE.BufferAttribute(new Float32Array(POINTS * size), size);
      a.setUsage(THREE.DynamicDrawUsage);
      points.setAttribute(name, a);
      return a;
    };
    return {
      ribbon,
      points,
      position: attr("position", 3),
      size: attr("aSize", 1),
      color: attr("aColor", 3),
      alpha: attr("aAlpha", 1),
      kind: attr("aKind", 1),
    };
  }, []);
  React.useEffect(
    () => () => {
      parts.ribbon.geometry.dispose();
      parts.points.dispose();
    },
    [parts],
  );

  const uniforms = React.useMemo(
    () => ({
      uTime: { value: 0 },
      uViewport: { value: new THREE.Vector2(1, 1) },
      uHalf: { value: 4 },
      uBase: { value: new THREE.Color("#888") },
      uAccent: { value: new THREE.Color("#2e6f40") },
      uBaseAlpha: { value: 0.4 },
      uPackets: { value: 0 },
      uNear: { value: 6 },
      uFar: { value: 14 },
      uPixel: { value: 1 },
      uScale: { value: 1 },
      uCard: { value: new THREE.Color("#fff") },
      uGlow: { value: 0.6 },
    }),
    [],
  );
  const palette = React.useMemo(
    () => ({ live: new THREE.Color(), lost: new THREE.Color(CAT_COLOR.tool), grey: new THREE.Color(), packet: new THREE.Color(), mix: new THREE.Color() }),
    [],
  );

  React.useEffect(() => {
    const apply = () => {
      const dark = isDarkTheme();
      uniforms.uBase.value.setStyle(themeColor("--muted-foreground", dark ? "#bcbab5" : "#4f4d47"));
      uniforms.uAccent.value.setStyle(themeColor("--primary", dark ? "#6fc082" : "#2e6f40"));
      uniforms.uCard.value.setStyle(themeColor("--card", dark ? "#171613" : "#fefdfc"));
      uniforms.uBaseAlpha.value = dark ? 0.42 : 0.4;
      uniforms.uGlow.value = dark ? 0.9 : 0.55;
      palette.live.setStyle(themeColor("--primary", dark ? "#6fc082" : "#2e6f40"));
      palette.packet.setStyle(themeColor("--primary", dark ? "#6fc082" : "#2e6f40"));
      palette.grey.setStyle(themeColor("--muted-foreground", dark ? "#bcbab5" : "#4f4d47"));
    };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, [uniforms, palette]);

  React.useEffect(() => {
    if (!slot) return;
    slot.style.cursor = "grab";
    slot.style.touchAction = "pan-y";
    return () => {
      slot.style.cursor = "";
    };
  }, [slot]);

  const sim = React.useMemo(
    () => ({
      time: 0,
      sparks: Array.from({ length: SPARKS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 })),
      nextSpark: 0,
      lastArrive: new Array(PACKETS).fill(-1),
    }),
    [],
  );

  const tmp = React.useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3() }), []);

  useFrame((state, delta) => {
    const dt = reduced ? 0 : Math.min(delta, 0.05);
    sim.time += dt;
    // reduced motion: one moment, chosen so packets are on their way and one is dropping
    const t = reduced ? 2.35 : sim.time;
    uniforms.uTime.value = t;
    if (slot) {
      const r = slot.getBoundingClientRect();
      uniforms.uViewport.value.set(r.width || 1, r.height || 1);
      const fit = THREE.MathUtils.clamp(r.width / (r.height || 1) / 2.3, 0.62, 1);
      group.current?.scale.setScalar(fit);
      uniforms.uScale.value = fit;
    }
    uniforms.uPixel.value = state.gl.getPixelRatio();

    const g = group.current;
    if (g && !reduced) g.rotation.y = Math.sin(t * 0.22) * 0.18;
    // the far network drifts away and back
    const rdx = 0.25 + Math.sin(t * 0.45) * 0.22;
    const rdy = Math.sin(t * 0.33) * 0.12;

    // the two broken ends of the bridge
    const gap = 0.55 + Math.sin(t * 0.6) * 0.18;
    const endL: V3 = [-gap / 2 - 0.05, -0.06 + Math.sin(t * 1.7) * 0.05, Math.sin(t * 1.3) * 0.05];
    const endR: V3 = [gap / 2 + 0.05 + rdx, 0.1 + rdy + Math.sin(t * 1.4 + 1) * 0.05, Math.cos(t * 1.1) * 0.05];

    const rb = parts.ribbon;
    let k = 0;
    for (const [a, b] of LEFT_LINKS) {
      rb.aA.setXYZ(k, ...LEFT[a]);
      rb.aB.setXYZ(k, ...LEFT[b]);
      rb.aState.setX(k, 1);
      k++;
    }
    for (const [a, b] of RIGHT_LINKS) {
      rb.aA.setXYZ(k, RIGHT[a][0] + rdx, RIGHT[a][1] + rdy, RIGHT[a][2]);
      rb.aB.setXYZ(k, RIGHT[b][0] + rdx, RIGHT[b][1] + rdy, RIGHT[b][2]);
      // a weak, flickering signal
      rb.aState.setX(k, 0.32 + 0.12 * Math.sin(t * 2.3 + k * 1.7));
      k++;
    }
    rb.aA.setXYZ(k, ...LEFT[0]);
    rb.aB.setXYZ(k, ...endL);
    rb.aState.setX(k, 2);
    k++;
    rb.aA.setXYZ(k, RIGHT[0][0] + rdx, RIGHT[0][1] + rdy, RIGHT[0][2]);
    rb.aB.setXYZ(k, ...endR);
    rb.aState.setX(k, 0.45);
    rb.aA.needsUpdate = true;
    rb.aB.needsUpdate = true;
    rb.aState.needsUpdate = true;

    // nodes
    let i = 0;
    const put = (p: V3, size: number, c: THREE.Color, alpha: number, kind: number) => {
      parts.position.setXYZ(i, p[0], p[1], p[2]);
      parts.size.setX(i, size);
      parts.color.setXYZ(i, c.r, c.g, c.b);
      parts.alpha.setX(i, alpha);
      parts.kind.setX(i, kind);
      i++;
    };
    LEFT.forEach((p, n) => put(p, n === 0 ? 62 : 44, palette.live, 1, 0));
    RIGHT.forEach((p, n) =>
      put([p[0] + rdx, p[1] + rdy, p[2]], n === 0 ? 62 : 44, palette.grey, 0.42 + 0.08 * Math.sin(t * 1.9 + n), 0),
    );

    // packets: leaf → gateway → broken end, then they fall
    const RUN = 1.6;
    const FALL = 1.1;
    for (let q = 0; q < PACKETS; q++) {
      const period = RUN + FALL + 0.4;
      const local = (t + (q * period) / PACKETS) % period;
      const src = LEFT[SOURCES[q % SOURCES.length]];
      let alpha = 1;
      if (local < RUN * 0.5) {
        tmp.a.set(...src).lerp(tmp.b.set(...LEFT[0]), local / (RUN * 0.5));
      } else if (local < RUN) {
        tmp.a.set(...LEFT[0]).lerp(tmp.b.set(...endL), (local - RUN * 0.5) / (RUN * 0.5));
      } else {
        const f = local - RUN;
        if (f < FALL) {
          // off the end: forward momentum, then gravity
          tmp.a.set(endL[0] + f * 0.55, endL[1] - 2.6 * f * f, endL[2] + f * 0.15 * (q % 2 ? 1 : -1));
          alpha = 1 - f / FALL;
          if (sim.lastArrive[q] < 0 && !reduced) {
            sim.lastArrive[q] = 1;
            for (let s = 0; s < 6; s++) {
              const sp = sim.sparks[sim.nextSpark];
              sim.nextSpark = (sim.nextSpark + 1) % SPARKS;
              sp.p.set(...endL);
              sp.v.set(0.4 + rand(t * 10 + s) * 0.9, (rand(t * 7 + s) - 0.3) * 1.6, (rand(t * 3 + s) - 0.5) * 1.2);
              sp.life = 1;
            }
          }
        } else {
          alpha = 0;
          sim.lastArrive[q] = -1;
        }
      }
      if (local < RUN) sim.lastArrive[q] = -1;
      // a falling packet warms from green to amber as it is lost
      const lost = local >= RUN ? Math.min(1, (local - RUN) * 2) : 0;
      palette.mix.copy(palette.packet).lerp(palette.lost, lost);
      put([tmp.a.x, tmp.a.y, tmp.a.z], 24 - lost * 4, palette.mix, alpha, 1);
    }

    // sparks where the packets drop off
    const sparkScale = tier === "high" ? 1 : 0.7;
    for (const sp of sim.sparks) {
      if (sp.life > 0) {
        sp.life -= dt * 1.6;
        sp.v.y -= dt * 2.4;
        sp.p.addScaledVector(sp.v, dt);
      }
      put([sp.p.x, sp.p.y, sp.p.z], 10 * sparkScale, palette.lost, Math.max(0, sp.life) * 0.9, 1);
    }

    parts.position.needsUpdate = true;
    parts.size.needsUpdate = true;
    parts.color.needsUpdate = true;
    parts.alpha.needsUpdate = true;
    parts.kind.needsUpdate = true;
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0.7, 9.5]} fov={32} near={0.5} far={40} />
      <OrbitControls
        domElement={slot}
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.5}
        minAzimuthAngle={-0.7}
        maxAzimuthAngle={0.7}
        minPolarAngle={Math.PI * 0.36}
        maxPolarAngle={Math.PI * 0.6}
      />
      <group ref={group}>
        <mesh geometry={parts.ribbon.geometry} frustumCulled={false} renderOrder={1}>
          <shaderMaterial
            vertexShader={RIBBON_VERT}
            fragmentShader={RIBBON_FRAG}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            depthTest={false}
          />
        </mesh>
        <points geometry={parts.points} frustumCulled={false} renderOrder={2}>
          <shaderMaterial
            vertexShader={POINT_VERT}
            fragmentShader={POINT_FRAG}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            depthTest={false}
          />
        </points>
      </group>
    </>
  );
}
