"use client";

import * as React from "react";
import * as THREE from "three";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls, OrthographicCamera } from "@react-three/drei";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import Scene3D, { useSceneSlot } from "../Scene3D";
import { isDarkTheme, themeColor, useGL } from "../gl-store";
import { AZIMUTH, LAYOUTS, MAX_BOXES, MAX_CYLS, PLINTH_H, type Layout, type Mode } from "./architecture/layout";
import { makeGlowTexture, makeHaloTexture, makeShadowTexture } from "./architecture/textures";

/**
 * The merchant platform as a small isometric model: one plinth per stop on the walkthrough, with
 * packets of light running between them. Follows the walkthrough's tour and step; clicking a stop
 * selects it there. Drag to turn it (within limits). All repeated shapes are instanced, so the
 * whole model is about a dozen draw calls.
 */

export type SceneStop = { label: string; caption: string };

type Props = {
  mode: Mode;
  active: number;
  stops: SceneStop[];
  onSelect: (index: number) => void;
  className?: string;
};

export default function ArchitectureScene({ className, ...props }: Props) {
  return (
    <Scene3D
      label={
        props.mode === "request"
          ? "3D model of the request path: merchant clients, load balancers, EKS pods, SQS workers, Postgres and observability"
          : "3D model of the delivery pipeline: pull request, CI, image build, integration tests, GitOps deploy and SLO monitoring"
      }
      className={cn("h-full w-full", className)}
    >
      <Model {...props} />
    </Scene3D>
  );
}

// Base view: looking down at about 34 degrees, turned a little to the right.
const POLAR = 0.98;
const TURN = 0.55;

/** Theme colours as linear THREE colours, refreshed when <html>'s class changes. */
function usePalette() {
  const [palette] = React.useState(() => ({
    base: new THREE.Color(),
    plinth: new THREE.Color(),
    accent: new THREE.Color(),
    accentSoft: new THREE.Color(),
    edge: new THREE.Color(),
    ink: new THREE.Color(),
    dark: false,
  }));
  const [version, setVersion] = React.useState(0);
  React.useEffect(() => {
    const read = () => {
      const dark = isDarkTheme();
      const card = new THREE.Color().setStyle(themeColor("--card", dark ? "#171613" : "#fefdfc"));
      const ink = new THREE.Color().setStyle(themeColor("--foreground", dark ? "#efeeeb" : "#1c1b15"));
      palette.dark = dark;
      palette.ink.copy(ink);
      palette.base.copy(card).lerp(ink, dark ? 0.2 : 0.015);
      palette.plinth.copy(card).lerp(ink, dark ? 0.085 : 0.05);
      palette.edge.copy(card).lerp(ink, dark ? 0.34 : 0.4);
      palette.accent.setStyle(themeColor("--primary", "#2e6f40"));
      palette.accentSoft.setStyle(themeColor("--accent-soft", dark ? "#1a3520" : "#cfffdc"));
      setVersion((v) => v + 1);
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, [palette]);
  return { palette, version };
}

/** How to frame a layout: the orbit target that centres it and its size on screen at the base view. */
function frame(layout: Layout) {
  const pts: THREE.Vector3[] = [];
  for (const n of layout.nodes) {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        pts.push(new THREE.Vector3(n.x + (sx * n.w) / 2, 0, n.z + (sz * n.d) / 2));
        pts.push(new THREE.Vector3(n.x + (sx * n.w) / 2, PLINTH_H + n.top, n.z + (sz * n.d) / 2));
      }
    pts.push(new THREE.Vector3(n.x + n.w / 2, -0.9, n.z + n.d / 2)); // room for the label
    pts.push(new THREE.Vector3(n.x, PLINTH_H + n.top + 1.6, n.z)); // the label sits above the stop
  }
  const dir = new THREE.Vector3().setFromSphericalCoords(1, POLAR, AZIMUTH);
  const forward = dir.clone().negate();
  const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; // prettier-ignore
  for (const p of pts) {
    const vx = p.dot(right);
    const vy = p.dot(up);
    x0 = Math.min(x0, vx);
    x1 = Math.max(x1, vx);
    y0 = Math.min(y0, vy);
    y1 = Math.max(y1, vy);
  }
  // Move the target along the view plane so the model sits in the middle of the frame.
  const target = right.clone().multiplyScalar((x0 + x1) / 2).add(up.clone().multiplyScalar((y0 + y1) / 2));
  // Then slide it down to the floor along the view direction, so orbiting turns about the model.
  toFloor(target, forward);
  return { target, forward, spanX: x1 - x0, spanY: y1 - y0 };
}

/** Slides a point along the view direction down to the floor, so orbiting turns about the model. */
function toFloor(p: THREE.Vector3, forward: THREE.Vector3) {
  return p.addScaledVector(forward, -p.y / forward.y);
}

/** The arcs between stops, sampled for the packets, and their tube geometry. */
function buildEdges(layout: Layout, low: boolean) {
  const rim = (n: Layout["nodes"][number], dx: number, dz: number) => {
    const t = Math.min(n.w / 2 / Math.max(Math.abs(dx), 1e-4), n.d / 2 / Math.max(Math.abs(dz), 1e-4)) * 0.86;
    return new THREE.Vector3(n.x + dx * t, PLINTH_H + 0.04, n.z + dz * t);
  };
  const main: THREE.BufferGeometry[] = [];
  const taps: THREE.BufferGeometry[] = [];
  const paths = layout.edges.map((e, i) => {
    const a = layout.nodes[e.from];
    const b = layout.nodes[e.to];
    const d = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
    const p0 = rim(a, d.x, d.z);
    const p3 = rim(b, -d.x, -d.z);
    const len = p0.distanceTo(p3);
    const h = Math.min(1.5, 0.22 * len + 0.35);
    const curve = new THREE.CubicBezierCurve3(
      p0,
      p0.clone().add(new THREE.Vector3(0, h, 0)).addScaledVector(d, len * 0.18),
      p3.clone().add(new THREE.Vector3(0, h, 0)).addScaledVector(d, -len * 0.18),
      p3,
    );
    (e.tap ? taps : main).push(new THREE.TubeGeometry(curve, low ? 28 : 48, e.tap ? 0.016 : 0.026, low ? 4 : 6, false));
    return { samples: curve.getSpacedPoints(64), length: curve.getLength(), tap: !!e.tap, seed: (i * 0.618) % 1, from: e.from, to: e.to };
  });
  const merge = (g: THREE.BufferGeometry[]) => {
    if (!g.length) return null;
    const m = mergeGeometries(g);
    g.forEach((x) => x.dispose());
    return m;
  };
  return { paths, main: merge(main), taps: merge(taps) };
}

const PACKETS_PER_EDGE = { main: 3, tap: 2 };
const MAX_PACKETS = 16 * PACKETS_PER_EDGE.main;

const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Pixel-snapped label placement, so the HTML labels stay sharp. */
const _v = new THREE.Vector3();
const _goal = new THREE.Vector3();
function crisp(el: THREE.Object3D, camera: THREE.Camera, size: { width: number; height: number }) {
  _v.setFromMatrixPosition(el.matrixWorld).project(camera);
  return [Math.round((_v.x * 0.5 + 0.5) * size.width), Math.round((-_v.y * 0.5 + 0.5) * size.height)];
}

function Model({ mode, active, stops, onSelect }: Omit<Props, "className">) {
  const slot = useSceneSlot();
  const { tier } = useGL();
  const low = tier === "low";
  const reduced = usePrefersReducedMotion();
  const { palette, version } = usePalette();
  const layout = LAYOUTS[mode];
  const view = React.useMemo(() => frame(layout), [layout]);
  const edges = React.useMemo(() => buildEdges(layout, low), [layout, low]);
  React.useEffect(
    () => () => {
      edges.main?.dispose();
      edges.taps?.dispose();
    },
    [edges],
  );

  const [hover, setHover] = React.useState<number | null>(null);
  // Fine pointers get drag-to-turn; on touch the panel must keep scrolling the page.
  const [canOrbit] = React.useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches);

  // Shared geometry and materials.
  const geo = React.useMemo(() => {
    const seg = low ? 1 : 3;
    return {
      box: new RoundedBoxGeometry(1, 1, 1, seg, 0.07),
      plinth: new RoundedBoxGeometry(1, 1, 1, seg, 0.12),
      cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, low ? 20 : 40, 1),
      plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      quad: new THREE.PlaneGeometry(1, 1),
      packet: new THREE.SphereGeometry(1, low ? 8 : 14, low ? 6 : 10),
    };
  }, [low]);
  const tex = React.useMemo(() => ({ shadow: makeShadowTexture(), glow: makeGlowTexture(), halo: makeHaloTexture() }), []);
  const mat = React.useMemo(() => {
    const solid = low
      ? new THREE.MeshLambertMaterial({ color: "#fff" })
      : new THREE.MeshStandardMaterial({ color: "#fff", roughness: 0.72, metalness: 0 });
    solid.toneMapped = false;
    const flat = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    return {
      solid,
      edge: flat({ transparent: true }),
      tap: flat({ transparent: true, opacity: 0.55 }),
      packet: flat({}),
      glow: flat({ map: tex.glow, transparent: true, depthWrite: false }),
      shadow: flat({ map: tex.shadow, transparent: true, depthWrite: false }),
      halo: flat({ map: tex.halo, transparent: true, depthWrite: false }),
    };
  }, [low, tex]);
  React.useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(mat).forEach((m) => m.dispose());
    },
    [geo, mat],
  );
  React.useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);

  // Colours that do not change per frame.
  React.useEffect(() => {
    mat.edge.color.copy(palette.edge);
    mat.tap.color.copy(palette.edge);
    mat.packet.color.copy(palette.accent);
    mat.glow.color.copy(palette.accent);
    mat.glow.blending = palette.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    mat.glow.opacity = palette.dark ? 0.75 : 0.5;
    mat.glow.needsUpdate = true;
    mat.shadow.color.copy(palette.dark ? new THREE.Color("#000") : palette.ink);
    mat.shadow.opacity = palette.dark ? 0.55 : 0.12;
    mat.halo.color.copy(palette.accent);
  }, [mat, palette, version]);

  const plinths = React.useRef<THREE.InstancedMesh>(null);
  const shadows = React.useRef<THREE.InstancedMesh>(null);
  const boxes = React.useRef<THREE.InstancedMesh>(null);
  const cyls = React.useRef<THREE.InstancedMesh>(null);
  const packets = React.useRef<THREE.InstancedMesh>(null);
  const glows = React.useRef<THREE.InstancedMesh>(null);
  const halo = React.useRef<THREE.Mesh>(null);
  const sway = React.useRef<THREE.Group>(null);
  const controls = React.useRef<React.ElementRef<typeof OrbitControls>>(null);
  const camera = React.useRef<THREE.OrthographicCamera>(null);

  // Per-stop animation state, kept outside React.
  const anim = React.useRef({
    sel: new Float32Array(8),
    hov: new Float32Array(8),
    appear: new Float32Array(8),
    start: -1,
    target: view.target.clone(),
    zoom: 0,
  });
  React.useEffect(() => {
    anim.current.start = -1; // the new tour builds in from the next frame
  }, [layout]);

  // Instance colours must exist before the first draw so the shader is built with them.
  React.useLayoutEffect(() => {
    for (const [mesh, n] of [
      [plinths.current, 8],
      [boxes.current, MAX_BOXES],
      [cyls.current, MAX_CYLS],
    ] as const) {
      if (!mesh) continue;
      for (let i = 0; i < n; i++) mesh.setColorAt(i, palette.base);
    }
  }, [palette, geo, mat]);

  // Hover ends when the pointer leaves the panel (the shared canvas only hears the page).
  React.useEffect(() => {
    if (!slot) return;
    const leave = () => setHover(null);
    slot.addEventListener("pointerleave", leave);
    return () => slot.removeEventListener("pointerleave", leave);
  }, [slot]);
  React.useEffect(() => {
    if (!slot) return;
    slot.style.cursor = hover != null ? "pointer" : canOrbit ? "grab" : "";
    return () => {
      slot.style.cursor = "";
    };
  }, [slot, hover, canOrbit]);

  const fromSlot = (e: ThreeEvent<PointerEvent | MouseEvent>) => !!slot && slot.contains(e.nativeEvent.target as Node);

  const m4 = React.useMemo(() => new THREE.Matrix4(), []);
  const q = React.useMemo(() => new THREE.Quaternion(), []);
  const col = React.useMemo(() => new THREE.Color(), []);
  const offset = React.useMemo(() => new THREE.Vector3().setFromSphericalCoords(40, POLAR, AZIMUTH), []);

  useFrame((state, delta) => {
    const a = anim.current;
    const dt = Math.min(delta, 0.05);
    const t = reduced ? 0 : state.clock.elapsedTime;
    const nodes = layout.nodes;
    if (a.start < 0) a.start = state.clock.elapsedTime;
    const since = state.clock.elapsedTime - a.start;

    // Camera: fit the model to the panel, ease the target on tour changes.
    const cam = camera.current;
    if (cam) {
      const w = cam.right - cam.left;
      const h = cam.top - cam.bottom;
      // Narrow panels can't show the whole tour legibly: they follow the selected stop instead.
      const follow = w < 640 && nodes[active];
      // Labels are fixed-size HTML, so keep room for half a label at each side.
      const fit = follow
        ? Math.min(w / 9, h / 5.2)
        : Math.max(1, Math.min((w - 112) / view.spanX, (h - 28) / view.spanY));
      const goal = follow ? toFloor(_goal.set(follow.x, 0.7, follow.z), view.forward) : view.target;
      a.zoom = a.zoom === 0 || reduced ? fit : a.zoom + (fit - a.zoom) * Math.min(1, dt * 6);
      if (Math.abs(cam.zoom - a.zoom) > 1e-3) {
        cam.zoom = a.zoom;
        cam.updateProjectionMatrix();
      }
      const k = reduced ? 1 : Math.min(1, dt * 4);
      const move = goal.clone().sub(a.target).multiplyScalar(k);
      a.target.add(move);
      if (controls.current) {
        controls.current.target.add(move);
        cam.position.add(move);
      } else {
        cam.position.copy(a.target).add(offset);
        cam.lookAt(a.target);
      }
    }

    // Gentle idle sway of the whole model.
    if (sway.current) sway.current.rotation.y = reduced ? 0 : Math.sin(t * 0.22) * 0.045;

    for (let i = 0; i < nodes.length; i++) {
      const k = reduced ? 1 : Math.min(1, dt * 9);
      a.sel[i] += ((i === active ? 1 : 0) - a.sel[i]) * k;
      a.hov[i] += ((i === hover && i !== active ? 1 : 0) - a.hov[i]) * k;
      a.appear[i] = reduced ? 1 : ease((since - i * 0.07) / 0.6);
    }

    // Plinths and their floor shadows.
    const pm = plinths.current;
    const sm = shadows.current;
    if (pm && sm) {
      nodes.forEach((n, i) => {
        const ap = a.appear[i];
        const s = 0.88 + 0.12 * ap;
        m4.makeScale(n.w * s, PLINTH_H * Math.max(ap, 0.001), n.d * s).setPosition(n.x, (PLINTH_H * ap) / 2, n.z);
        pm.setMatrixAt(i, m4);
        col.copy(palette.plinth).lerp(palette.accentSoft, Math.max(a.sel[i], a.hov[i] * 0.7) * 0.75);
        pm.setColorAt(i, col);
        m4.makeScale(n.w * 1.9 * s, 1, n.d * 1.9 * s).setPosition(n.x, 0.002, n.z);
        sm.setMatrixAt(i, m4);
      });
      pm.count = sm.count = nodes.length;
      pm.instanceMatrix.needsUpdate = sm.instanceMatrix.needsUpdate = true;
      if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
    }

    // Everything standing on the plinths.
    const bm = boxes.current;
    const cm = cyls.current;
    if (bm && cm) {
      let nb = 0;
      let nc = 0;
      nodes.forEach((n, i) => {
        const ap = a.appear[i];
        const hl = a.sel[i];
        const lift = a.hov[i] * 0.08;
        for (const p of n.parts) {
          let x = p.x;
          let y = p.y + lift;
          let sx = p.sx;
          let sy = p.sy;
          let sz = p.sz;
          let blink = 0;
          if (p.anim === "bob") y += Math.sin(t * 1.5 + p.phase) * 0.035;
          else if (p.anim === "bar") sy *= 0.45 + 0.55 * (0.5 + 0.3 * Math.sin(t * 0.9 + p.phase) + 0.2 * Math.sin(t * 2.3 + p.phase * 1.7));
          else if (p.anim === "slide") {
            const u = (t * 0.2 + p.phase) % 1;
            x = -0.84 + u * 1.68;
            const s = smooth(0, 0.12, u) * smooth(1, 0.86, u);
            sx *= s;
            sy *= s;
            sz *= s;
          } else if (p.anim === "blink" && !reduced) blink = Math.pow(Math.max(0, Math.sin(t * 1.8 - p.phase * Math.PI * 2)), 10);
          const mix = p.tone === "accent" ? 0.6 + 0.4 * hl : Math.min(1, hl * 0.82 + a.hov[i] * 0.12 + blink * 0.6);
          col.copy(palette.base).lerp(palette.accent, mix);
          const h = Math.max(sy * ap, 0.001);
          m4.makeScale(sx, h, sz).setPosition(n.x + x, PLINTH_H * ap + y * ap + h / 2, n.z + p.z);
          if (p.shape === "box") {
            bm.setMatrixAt(nb, m4);
            bm.setColorAt(nb++, col);
          } else {
            cm.setMatrixAt(nc, m4);
            cm.setColorAt(nc++, col);
          }
        }
      });
      bm.count = nb;
      cm.count = nc;
      bm.instanceMatrix.needsUpdate = cm.instanceMatrix.needsUpdate = true;
      if (bm.instanceColor) bm.instanceColor.needsUpdate = true;
      if (cm.instanceColor) cm.instanceColor.needsUpdate = true;
    }

    // Packets of light along the arcs, with a camera-facing glow each.
    const km = packets.current;
    const gm = glows.current;
    if (km && gm && sway.current) {
      sway.current.getWorldQuaternion(q).invert().multiply(state.camera.quaternion);
      const glowScale = new THREE.Vector3();
      let n = 0;
      for (const e of edges.paths) {
        const ready = Math.min(a.appear[e.from], a.appear[e.to]);
        if (ready < 0.98) continue;
        const per = e.tap ? PACKETS_PER_EDGE.tap : PACKETS_PER_EDGE.main;
        const speed = (e.tap ? 1.1 : 2.0) / e.length;
        const into = e.to === active ? 1.25 : 1;
        for (let k = 0; k < per; k++) {
          const u = reduced ? (k + 0.5) / per : (t * speed + k / per + e.seed) % 1;
          const f = u * (e.samples.length - 1);
          const j = Math.floor(f);
          const p = e.samples[j].clone().lerp(e.samples[Math.min(j + 1, e.samples.length - 1)], f - j);
          const s = smooth(0, 0.06, u) * smooth(1, 0.94, u) * (e.tap ? 0.055 : 0.075) * into;
          m4.makeScale(s, s, s).setPosition(p);
          km.setMatrixAt(n, m4);
          const g = s * (low ? 7 : 8);
          m4.compose(p, q, glowScale.set(g, g, g));
          gm.setMatrixAt(n++, m4);
        }
      }
      km.count = gm.count = n;
      km.instanceMatrix.needsUpdate = gm.instanceMatrix.needsUpdate = true;
    }

    // Edges fade in after the stops.
    const edgeIn = smooth(0.3, 0.9, since - nodes.length * 0.07);
    mat.edge.opacity = reduced ? 1 : edgeIn;
    mat.tap.opacity = (reduced ? 1 : edgeIn) * 0.55;

    // Floor glow under the selected stop.
    const sel = nodes[active];
    const hm = halo.current;
    if (hm && sel) {
      const k = hm.visible && !reduced ? Math.min(1, dt * 8) : 1;
      hm.visible = true;
      hm.position.x += (sel.x - hm.position.x) * k;
      hm.position.z += (sel.z - hm.position.z) * k;
      hm.scale.x += (sel.w * 1.55 - hm.scale.x) * k;
      hm.scale.z += (sel.d * 1.55 - hm.scale.z) * k;
      (hm.material as THREE.MeshBasicMaterial).opacity = (palette.dark ? 0.7 : 0.55) + (reduced ? 0 : Math.sin(t * 2.2) * 0.12);
    }
  });

  return (
    <>
      <OrthographicCamera
        ref={camera}
        makeDefault
        position={view.target.clone().add(offset).toArray()}
        near={0.1}
        far={200}
        zoom={40}
        onUpdate={(c) => c.lookAt(view.target)}
      />
      {canOrbit && slot && (
        <OrbitControls
          ref={controls}
          domElement={slot}
          makeDefault={false}
          target={anim.current.target.toArray()}
          enableZoom={false}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          rotateSpeed={0.55}
          minPolarAngle={POLAR - 0.42}
          maxPolarAngle={Math.min(1.32, POLAR + 0.3)}
          minAzimuthAngle={AZIMUTH - TURN}
          maxAzimuthAngle={AZIMUTH + TURN}
        />
      )}

      <ambientLight intensity={palette.dark ? 0.5 : 0.35} />
      <hemisphereLight args={["#ffffff", palette.dark ? "#6b6a64" : "#b5b2aa", palette.dark ? 1.7 : 1.6]} />
      <directionalLight position={[-5, 10, 6]} intensity={palette.dark ? 1.6 : 1.36} />

      <group ref={sway}>
        <Floor dark={palette.dark} ink={palette.ink} version={version} at={view.target} />
        <instancedMesh ref={shadows} args={[geo.plane, mat.shadow, 8]} renderOrder={1} frustumCulled={false} />
        <mesh ref={halo} geometry={geo.plane} material={mat.halo} position={[0, 0.004, 0]} visible={false} renderOrder={2} />
        <instancedMesh ref={plinths} args={[geo.plinth, mat.solid, 8]} frustumCulled={false} />
        <instancedMesh ref={boxes} args={[geo.box, mat.solid, MAX_BOXES]} frustumCulled={false} />
        <instancedMesh ref={cyls} args={[geo.cyl, mat.solid, MAX_CYLS]} frustumCulled={false} />
        {edges.main && <mesh geometry={edges.main} material={mat.edge} />}
        {edges.taps && <mesh geometry={edges.taps} material={mat.tap} />}
        <instancedMesh ref={packets} args={[geo.packet, mat.packet, MAX_PACKETS]} frustumCulled={false} />
        <instancedMesh ref={glows} args={[geo.quad, mat.glow, MAX_PACKETS]} frustumCulled={false} renderOrder={3} />

        {layout.nodes.map((n, i) => (
          <mesh
            key={`${mode}-hit-${i}`}
            position={[n.x, (PLINTH_H + n.top) / 2, n.z]}
            visible={false}
            onPointerOver={(e) => {
              if (!fromSlot(e)) return;
              e.stopPropagation();
              setHover(i);
            }}
            onPointerOut={() => setHover((h) => (h === i ? null : h))}
            onClick={(e) => {
              if (!fromSlot(e) || e.delta > 6) return;
              e.stopPropagation();
              onSelect(i);
            }}
          >
            <boxGeometry args={[n.w, PLINTH_H + n.top + 0.1, n.d]} />
          </mesh>
        ))}

        {layout.nodes.map((n, i) => {
          const stop = stops[i];
          if (!stop) return null;
          const isActive = i === active;
          const isHover = i === hover;
          return (
            <Html
              key={`${mode}-label-${i}`}
              // Keep labels clear of the model. Floor-level HTML cards project into the next
              // stop at an isometric angle; placing the anchor above the tallest shape instead
              // gives each stop its own visual lane, even when the selected/hovered state changes.
              position={[n.x, PLINTH_H + n.top + 0.95, n.z]}
              calculatePosition={crisp}
              zIndexRange={[20, 10]}
              pointerEvents="none"
            >
              <div className="pointer-events-none absolute bottom-1 left-0 flex w-0 justify-center">
                <div
                  className={cn(
                    "flex flex-col items-center whitespace-nowrap rounded-md border px-2 py-1 leading-none shadow-e1 transition-[color,background-color,border-color,opacity] duration-quick ease-enter",
                    isActive
                      ? "border-primary/45 bg-popover text-foreground"
                      : isHover
                        ? "border-input bg-popover text-foreground"
                        : "hidden border-border/80 bg-popover/90 text-muted-foreground sm:flex",
                  )}
                >
                  <span className="flex items-center gap-1.5 text-micro font-medium">
                    <span
                      className={cn(
                        "font-mono text-micro tabular-nums",
                        isActive ? "text-accent-text" : "text-ink-3",
                      )}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {stop.label}
                  </span>
                </div>
              </div>
            </Html>
          );
        })}
      </group>
    </>
  );
}

/** A faint isometric grid on the floor that fades out toward the edges. */
function Floor({ dark, ink, version, at }: { dark: boolean; ink: THREE.Color; version: number; at: THREE.Vector3 }) {
  const geometry = React.useMemo(() => {
    const pts: number[] = [];
    const X = 16;
    const Z = 11;
    for (let x = -X; x <= X; x++) pts.push(x, 0, -Z, x, 0, Z);
    for (let z = -Z; z <= Z; z++) pts.push(-X, 0, z, X, 0, z);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  const uniforms = React.useMemo(() => ({ uColor: { value: new THREE.Color() }, uAlpha: { value: 0.1 } }), []);
  React.useEffect(() => {
    uniforms.uColor.value.copy(ink);
    uniforms.uAlpha.value = dark ? 0.07 : 0.06;
  }, [uniforms, ink, dark, version]);
  React.useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineSegments geometry={geometry} frustumCulled={false} position={[Math.round(at.x), 0, Math.round(at.z)]}>
      <shaderMaterial
        uniforms={uniforms}
        transparent
        depthWrite={false}
        toneMapped={false}
        vertexShader={
          /* glsl */ `
          varying vec2 vXZ;
          void main() {
            vXZ = position.xz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`
        }
        fragmentShader={
          /* glsl */ `
          uniform vec3 uColor;
          uniform float uAlpha;
          varying vec2 vXZ;
          void main() {
            float d = length(vXZ * vec2(0.62, 0.9));
            gl_FragColor = vec4(uColor, uAlpha * (1.0 - smoothstep(3.0, 9.5, d)));
            #include <colorspace_fragment>
          }`
        }
      />
    </lineSegments>
  );
}
