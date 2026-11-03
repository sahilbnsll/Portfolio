"use client";

import * as React from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Scene3D, useSceneSlot } from "@/components/three/Scene3D";
import { isDarkTheme, themeColor, useGL } from "@/components/three/gl-store";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import {
  CAT_COLOR,
  CAT_LABEL,
  SKILL_NODES,
  START_ID,
  infoFor,
  labelOf,
  neighborIds,
  nodeById,
  type Cat,
} from "@/lib/skill-graph";
import { NODE_SIZE, SHELL, buildOrbitLayout } from "./skills/layout";
import { CHIP_FILL, buildChipAtlas, buildLabelAtlas, type Atlas, type LabelAtlas } from "./skills/atlas";
import {
  CHIP_FRAG,
  CHIP_VERT,
  LABEL_FRAG,
  LABEL_VERT,
  RIBBON_FRAG,
  RIBBON_VERT,
  quadGeometry,
  ribbonGeometry,
} from "./skills/shaders";

/**
 * The skill map as a small 3D orbit: DevOps in the middle, outcomes close in, platforms, tools and
 * languages on wider shells, every connection a link with packets of light running outward.
 * Drag to turn it (the wheel is left to the page), hover a skill to light it and its neighbours,
 * select it to open the Explore view from there.
 */

type Bus = {
  hovered: string | null;
  setHovered: (id: string | null) => void;
  select: (id: string) => void;
};

const LEGEND: Cat[] = ["outcome", "platform", "tool", "language"];

export default function SkillOrbit({
  onExplore,
  fallback,
}: {
  onExplore: (id: string) => void;
  /** Shown when the device has no WebGL. */
  fallback: React.ReactNode;
}) {
  const [hovered, setHoveredState] = React.useState<string | null>(null);
  const exploreRef = React.useRef(onExplore);
  exploreRef.current = onExplore;
  const bus = React.useMemo<Bus>(() => {
    const b: Bus = {
      hovered: null,
      setHovered: (id) => {
        if (b.hovered === id) return;
        b.hovered = id;
        setHoveredState(id);
      },
      select: (id) => exploreRef.current(id),
    };
    return b;
  }, []);

  const { ready } = useGL();
  // GLRoot comes up just after first paint; only fall back to 2D once it has had its chance.
  const [settled, setSettled] = React.useState(false);
  React.useEffect(() => {
    const t = window.setTimeout(() => setSettled(true), 1500);
    return () => window.clearTimeout(t);
  }, []);

  const node = hovered ? nodeById(hovered) : undefined;

  if (!ready && settled) return <>{fallback}</>;

  return (
    <div className="flex flex-col gap-3">
      <div
        className="relative overflow-hidden rounded-2xl border border-border/50 bg-card/40"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 55% 60% at 50% 50%, hsl(var(--primary) / 0.09), transparent 70%)",
        }}
      >
        <Scene3D
          label="Skill map in 3D: DevOps at the centre, linked to outcomes, platforms, tools and languages."
          className="h-[26rem] w-full sm:h-[32rem]"
          fallback={<div className="h-full w-full" />}
        >
          <OrbitScene bus={bus} />
        </Scene3D>
      </div>

      <div className="flex min-h-[2.75rem] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1 text-small">
        {node ? (
          <>
            <p className="min-w-0 flex-1 truncate text-muted-foreground">
              <span className="font-semibold text-foreground">{labelOf(node)}</span>
              <span
                className="mx-2 inline-block h-2 w-2 rounded-full align-middle"
                style={{ backgroundColor: CAT_COLOR[node.cat] }}
                aria-hidden="true"
              />
              <span>{CAT_LABEL[node.cat]}</span>
              {infoFor(node).text && <span className="hidden sm:inline">{` · ${infoFor(node).text}`}</span>}
            </p>
            <button
              type="button"
              onClick={() => onExplore(node.id)}
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-medium text-primary outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Explore from here
              <Icon name="arrow_forward" size={16} />
            </button>
          </>
        ) : (
          <>
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground" aria-label="Legend">
              {LEGEND.map((c) => (
                <li key={c} className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CAT_COLOR[c] }} aria-hidden="true" />
                  {CAT_LABEL[c]}
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground">Drag to turn · select a skill to explore it</p>
          </>
        )}
      </div>

      {/* Keyboard and screen-reader route into the same map: focusing a skill lights it up above. */}
      <ul className="sr-only" aria-label="Skills in the 3D map">
        {SKILL_NODES.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              onFocus={() => bus.setHovered(n.id)}
              onBlur={() => bus.setHovered(null)}
              onClick={() => onExplore(n.id)}
            >
              {`Explore from ${labelOf(n)}`}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── The scene ─────────────────────────────────────────────────────────────────────────

const LAYOUT = buildOrbitLayout();
const N = SKILL_NODES.length;
const NEIGHBORS = SKILL_NODES.map((n) => neighborIds(n.id));
const INDEX = new Map(SKILL_NODES.map((n, i) => [n.id, i]));
const SHELL_ORDER: Record<Cat, number> = { hub: 0, outcome: 1, platform: 2, tool: 3, language: 4 };

const atlasCache = new Map<number, Promise<[Atlas, LabelAtlas]>>();
function loadAtlases(cellPx: number) {
  let p = atlasCache.get(cellPx);
  if (!p) {
    p = Promise.all([buildChipAtlas(SKILL_NODES, cellPx), buildLabelAtlas(SKILL_NODES)]);
    atlasCache.set(cellPx, p);
  }
  return p;
}

function seeded(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const easeOutBack = (x: number) => {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

function OrbitScene({ bus }: { bus: Bus }) {
  const slot = useSceneSlot();
  const { tier } = useGL();
  const reduced = usePrefersReducedMotion();
  const high = tier === "high";
  const [atlases, setAtlases] = React.useState<[Atlas, LabelAtlas] | null>(null);

  React.useEffect(() => {
    let live = true;
    loadAtlases(high ? 256 : 128).then((a) => live && setAtlases(a));
    return () => {
      live = false;
    };
  }, [high]);

  if (!atlases) return null;
  return <OrbitContent bus={bus} slot={slot} atlas={atlases[0]} labels={atlases[1]} reduced={reduced} high={high} />;
}

function OrbitContent({
  bus,
  slot,
  atlas,
  labels,
  reduced,
  high,
}: {
  bus: Bus;
  slot: HTMLElement | undefined;
  atlas: Atlas;
  labels: LabelAtlas;
  reduced: boolean;
  high: boolean;
}) {
  const group = React.useRef<THREE.Group>(null);
  const controls = React.useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera);

  const L = LAYOUT.links.length;
  const parts = React.useMemo(() => {
    const ribbon = ribbonGeometry(L);
    LAYOUT.links.forEach((l, k) => {
      ribbon.aSeed.setX(k, seeded(k + 7));
      ribbon.aStrength.setX(k, l.strength);
      ribbon.aState.setX(k, 1);
    });
    const chips = quadGeometry(N, { aPos: 3, aSize: 1, aCell: 2, aColor: 3, aState: 1 });
    const tags = quadGeometry(N, { aPos: 3, aUV: 4, aHalf: 2, aRadius: 1, aAlpha: 1 });

    const rings = new THREE.BufferGeometry();
    const ringPts: number[] = [];
    const tilts = [0.16, -0.1, 0.06];
    [SHELL.outcome, SHELL.platform, SHELL.tool].forEach((r, k) => {
      const seg = 160;
      const m = new THREE.Matrix4().makeRotationX(tilts[k]).multiply(new THREE.Matrix4().makeRotationZ(tilts[k] * 0.7));
      const v = new THREE.Vector3();
      for (let i = 0; i < seg; i++) {
        for (const j of [i, i + 1]) {
          const a = (j / seg) * Math.PI * 2;
          v.set(Math.cos(a) * r, 0, Math.sin(a) * r).applyMatrix4(m);
          ringPts.push(v.x, v.y, v.z);
        }
      }
    });
    rings.setAttribute("position", new THREE.Float32BufferAttribute(ringPts, 3));
    return { ribbon, chips, tags, rings };
  }, [L]);

  React.useEffect(
    () => () => {
      parts.ribbon.geometry.dispose();
      parts.chips.geometry.dispose();
      parts.tags.geometry.dispose();
      parts.rings.dispose();
    },
    [parts],
  );

  const uniforms = React.useMemo(
    () => ({
      uTime: { value: 0 },
      uViewport: { value: new THREE.Vector2(1, 1) },
      uHalf: { value: 7 },
      uBase: { value: new THREE.Color("#888") },
      uAccent: { value: new THREE.Color("#2e6f40") },
      uBaseAlpha: { value: 0.35 },
      uPackets: { value: 1 },
      uNear: { value: 8 },
      uFar: { value: 18 },
      uAtlas: { value: atlas.texture },
      uCellSize: { value: atlas.cell },
      uChipFill: { value: CHIP_FILL },
      uHalo: { value: 1.75 },
      uGlow: { value: 0.6 },
      uShadow: { value: new THREE.Color("#fff") },
      uLabels: { value: labels.texture },
      uText: { value: new THREE.Color("#111") },
      uHaloColor: { value: new THREE.Color("#fff") },
    }),
    [atlas, labels],
  );
  const ringColor = React.useMemo(() => new THREE.Color("#888"), []);
  const ringMat = React.useRef<THREE.LineBasicMaterial>(null);

  // Theme colours, re-read whenever the theme switches.
  React.useEffect(() => {
    const apply = () => {
      const dark = isDarkTheme();
      uniforms.uBase.value.setStyle(themeColor("--muted-foreground", dark ? "#bcbab5" : "#4f4d47"));
      uniforms.uAccent.value.setStyle(themeColor("--primary", dark ? "#6fc082" : "#2e6f40"));
      uniforms.uText.value.setStyle(themeColor("--foreground", dark ? "#efeeeb" : "#1c1b15"));
      uniforms.uHaloColor.value.setStyle(themeColor("--card", dark ? "#171613" : "#fefdfc"));
      uniforms.uShadow.value.setStyle(themeColor("--card", dark ? "#171613" : "#fefdfc"));
      uniforms.uBaseAlpha.value = dark ? 0.3 : 0.3;
      uniforms.uGlow.value = (dark ? 0.85 : 0.5) * (high ? 1 : 0.7);
      ringColor.setStyle(themeColor("--foreground", dark ? "#efeeeb" : "#1c1b15"));
      if (ringMat.current) {
        ringMat.current.opacity = dark ? 0.1 : 0.11;
        ringMat.current.color.copy(ringColor);
      }
    };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, [uniforms, ringColor, high]);

  // Per-node animation state, kept outside React.
  const sim = React.useMemo(() => {
    const delay = SKILL_NODES.map((n, i) => SHELL_ORDER[n.cat] * 0.13 + seeded(i) * 0.25);
    return {
      time: 0,
      state: new Float32Array(N).fill(1),
      label: new Float32Array(N),
      link: new Float32Array(L).fill(1),
      world: new Float32Array(N * 3),
      delay,
      phase: SKILL_NODES.map((_, i) => seeded(i + 99) * Math.PI * 2),
      order: SKILL_NODES.map((_, i) => i),
      appear: new Float32Array(N),
      screen: new Float32Array(N * 3), // x, y, radius in CSS px within the slot
      view: new Float32Array(N), // camera depth, for picking the nearest
      rect: { width: 1, height: 1 },
    };
  }, [L]);

  // Pointer: hover to light a skill, click (or tap twice) to explore from it, drag to turn.
  React.useEffect(() => {
    if (!slot) return;
    slot.style.cursor = "grab";
    slot.style.touchAction = "pan-y";
    let down: { x: number; y: number } | null = null;
    let moved = false;

    const pick = (e: PointerEvent): string | null => {
      const r = slot.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      let best = -1;
      let bestDepth = Infinity;
      for (let i = 0; i < N; i++) {
        const dx = x - sim.screen[i * 3];
        const dy = y - sim.screen[i * 3 + 1];
        const rr = sim.screen[i * 3 + 2] + 3;
        if (dx * dx + dy * dy < rr * rr && sim.view[i] < bestDepth) {
          best = i;
          bestDepth = sim.view[i];
        }
      }
      return best >= 0 ? SKILL_NODES[best].id : null;
    };

    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
      moved = false;
    };
    const onMove = (e: PointerEvent) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) {
        moved = true;
        slot.style.cursor = "grabbing";
      }
      if (e.pointerType === "touch") return;
      if (moved) {
        bus.setHovered(null);
        return;
      }
      const id = pick(e);
      bus.setHovered(id);
      slot.style.cursor = id ? "pointer" : "grab";
    };
    const onUp = (e: PointerEvent) => {
      const wasClick = down && !moved;
      down = null;
      slot.style.cursor = "grab";
      if (!wasClick) return;
      const id = pick(e);
      if (e.pointerType === "touch") {
        // first tap lights the skill, a second tap on it explores
        if (id && bus.hovered === id) bus.select(id);
        else bus.setHovered(id);
      } else if (id) {
        bus.select(id);
      }
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") bus.setHovered(null);
    };
    slot.addEventListener("pointerdown", onDown);
    slot.addEventListener("pointermove", onMove);
    slot.addEventListener("pointerup", onUp);
    slot.addEventListener("pointerleave", onLeave);
    return () => {
      slot.removeEventListener("pointerdown", onDown);
      slot.removeEventListener("pointermove", onMove);
      slot.removeEventListener("pointerup", onUp);
      slot.removeEventListener("pointerleave", onLeave);
      slot.style.cursor = "";
    };
  }, [slot, bus, sim]);

  const mv = React.useMemo(() => new THREE.Matrix4(), []);
  const v = React.useMemo(() => new THREE.Vector4(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    sim.time += dt;
    const t = sim.time;
    uniforms.uTime.value = reduced ? 3.2 : t;
    uniforms.uPackets.value = reduced ? 0 : 1;

    if (slot) {
      const r = slot.getBoundingClientRect();
      sim.rect.width = r.width || 1;
      sim.rect.height = r.height || 1;
    }
    const W = sim.rect.width;
    const H = sim.rect.height;
    uniforms.uViewport.value.set(W, H);

    // narrow slots (phones) get a smaller map rather than a cropped one
    const g = group.current;
    if (!g) return;
    const fit = THREE.MathUtils.clamp(W / H / 1.75, 0.58, 1);
    g.scale.setScalar(fit);
    const camDist = state.camera.position.length();
    uniforms.uNear.value = camDist - 4.5 * fit;
    uniforms.uFar.value = camDist + 5 * fit;

    const hov = bus.hovered;
    const hi = hov != null ? INDEX.get(hov) ?? -1 : -1;
    if (controls.current) controls.current.autoRotate = !reduced && hi < 0;

    const k = Math.min(1, dt * 9);
    for (let i = 0; i < N; i++) {
      const n = SKILL_NODES[i];
      const target = hi < 0 ? 1 : i === hi ? 3 : NEIGHBORS[hi].has(n.id) ? 2 : 0;
      sim.state[i] += (target - sim.state[i]) * k;
      const major = n.cat === "hub" || n.cat === "outcome";
      const lt = hi < 0 ? (major ? 1 : 0) : i === hi || target === 2 ? 1 : major ? 0.2 : 0;
      sim.label[i] += (lt - sim.label[i]) * k;

      const appear = reduced ? 1 : easeOutBack(THREE.MathUtils.clamp((t - sim.delay[i]) / 0.9, 0, 1));
      const bob = reduced || !high ? 0 : 0.07;
      const ph = sim.phase[i];
      const spread = reduced ? 1 : 1 - Math.pow(1 - THREE.MathUtils.clamp((t - sim.delay[i] * 0.6) / 1.1, 0, 1), 3);
      sim.world[i * 3] = LAYOUT.pos[i * 3] * spread + Math.sin(t * 0.7 + ph) * bob;
      sim.world[i * 3 + 1] = LAYOUT.pos[i * 3 + 1] * spread + Math.sin(t * 0.9 + ph * 1.3) * bob;
      sim.world[i * 3 + 2] = LAYOUT.pos[i * 3 + 2] * spread + Math.cos(t * 0.6 + ph) * bob;
      sim.appear[i] = appear;
    }
    for (let j = 0; j < L; j++) {
      const l = LAYOUT.links[j];
      const target = hi < 0 ? 1 : l.a === hi || l.b === hi ? 2 : 0;
      sim.link[j] += (target - sim.link[j]) * k;
    }

    // Project every node: back-to-front order for blending, screen spots for picking.
    state.camera.updateMatrixWorld();
    g.updateMatrixWorld();
    mv.multiplyMatrices(state.camera.matrixWorldInverse, g.matrixWorld);
    const P = state.camera.projectionMatrix;
    const p11 = P.elements[5];
    for (let i = 0; i < N; i++) {
      v.set(sim.world[i * 3], sim.world[i * 3 + 1], sim.world[i * 3 + 2], 1).applyMatrix4(mv);
      const z = -v.z;
      sim.view[i] = z;
      v.applyMatrix4(P);
      const size = NODE_SIZE[SKILL_NODES[i].cat] * fit * sim.appear[i];
      const grow = 1 + 0.16 * THREE.MathUtils.clamp(sim.state[i] - 2, 0, 1);
      sim.screen[i * 3] = (v.x / v.w * 0.5 + 0.5) * W;
      sim.screen[i * 3 + 1] = (-v.y / v.w * 0.5 + 0.5) * H;
      sim.screen[i * 3 + 2] = ((size * grow * p11) / v.w) * H * 0.5;
    }
    sim.order.sort((a, b) => sim.view[b] - sim.view[a]);

    const c = parts.chips.attrs;
    const tg = parts.tags.attrs;
    for (let s = 0; s < N; s++) {
      const i = sim.order[s];
      const n = SKILL_NODES[i];
      const x = sim.world[i * 3];
      const y = sim.world[i * 3 + 1];
      const z = sim.world[i * 3 + 2];
      c.aPos.setXYZ(s, x, y, z);
      c.aSize.setX(s, NODE_SIZE[n.cat] * sim.appear[i]);
      c.aCell.setXY(s, atlas.cells[i * 2], atlas.cells[i * 2 + 1]);
      const col = n.id === START_ID ? CAT_COLOR.hub : CAT_COLOR[n.cat];
      tmpColor.set(col);
      c.aColor.setXYZ(s, tmpColor.r, tmpColor.g, tmpColor.b);
      c.aState.setX(s, sim.state[i]);
      tg.aPos.setXYZ(s, x, y, z);
      tg.aUV.setXYZW(s, labels.uv[i * 4], labels.uv[i * 4 + 1], labels.uv[i * 4 + 2], labels.uv[i * 4 + 3]);
      tg.aHalf.setXY(s, labels.half[i * 2], labels.half[i * 2 + 1]);
      const grow = 1 + 0.16 * THREE.MathUtils.clamp(sim.state[i] - 2, 0, 1);
      tg.aRadius.setX(s, NODE_SIZE[n.cat] * grow * fit);
      tg.aAlpha.setX(s, sim.label[i] * Math.min(1, sim.appear[i]));
    }
    for (const a of Object.values(c)) a.needsUpdate = true;
    for (const a of Object.values(tg)) a.needsUpdate = true;

    const rb = parts.ribbon;
    for (let j = 0; j < L; j++) {
      const { a, b } = LAYOUT.links[j];
      rb.aA.setXYZ(j, sim.world[a * 3], sim.world[a * 3 + 1], sim.world[a * 3 + 2]);
      rb.aB.setXYZ(j, sim.world[b * 3], sim.world[b * 3 + 1], sim.world[b * 3 + 2]);
      rb.aState.setX(j, sim.link[j] * Math.min(1, sim.appear[b]));
    }
    rb.aA.needsUpdate = true;
    rb.aB.needsUpdate = true;
    rb.aState.needsUpdate = true;
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 5.6, 13.9]} fov={30} near={0.5} far={60} />
      <OrbitControls
        ref={controls}
        domElement={slot}
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.6}
        autoRotateSpeed={0.55}
        minPolarAngle={Math.PI * 0.22}
        maxPolarAngle={Math.PI * 0.72}
      />
      <group ref={group}>
        <lineSegments geometry={parts.rings} frustumCulled={false} renderOrder={0}>
          <lineBasicMaterial ref={ringMat} color={ringColor} transparent opacity={0.1} depthWrite={false} />
        </lineSegments>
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
        <mesh geometry={parts.chips.geometry} frustumCulled={false} renderOrder={2}>
          <shaderMaterial
            vertexShader={CHIP_VERT}
            fragmentShader={CHIP_FRAG}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            depthTest={false}
          />
        </mesh>
        <mesh geometry={parts.tags.geometry} frustumCulled={false} renderOrder={3}>
          <shaderMaterial
            vertexShader={LABEL_VERT}
            fragmentShader={LABEL_FRAG}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            depthTest={false}
          />
        </mesh>
      </group>
    </>
  );
}

const tmpColor = new THREE.Color();
