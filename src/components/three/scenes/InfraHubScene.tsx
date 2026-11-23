"use client";

import * as React from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { isDarkTheme, useGL } from "@/components/three/gl-store";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { STAGES, type Phase, type SimState, type StageStatus } from "./InfraHub";

/**
 * The 3D board for "Ship a change" (src/components/three/scenes/InfraHub.tsx): eight building
 * blocks laid out as a snake, front row left to right, back row right to left, wired in order.
 * Each block sits on a plinth: a body with a status light strip, labelled sides (stage and tool)
 * and the tool's app tile on top. The running stage lifts off its plinth and glows, a packet of light carries the change along each pipe, finished stages
 * stay lit, and a failed check turns red while the packet runs back to the sync block.
 */

const N = STAGES.length;
const COL = [-3.75, -1.25, 1.25, 3.75];
const ROW = 1.7;

/** Front row (towards the camera) left to right, then the back row right to left. */
const nodePos = (i: number) =>
  i < 4 ? new THREE.Vector3(COL[i], 0, ROW) : new THREE.Vector3(COL[7 - i], 0, -ROW);

/** The pipe into stage i (from stage i - 1). */
const segment = (i: number) => {
  const a = nodePos(i - 1).setY(0.06);
  const b = nodePos(i).setY(0.06);
  return new THREE.LineCurve3(a, b);
};

/** A block: plinth, body, light strip (world units). The body's top is BODY_TOP. */
const BLOCK = { plinth: 1.78, plinthH: 0.16, body: 1.4, bodyH: 0.92, strip: 0.1 };
const BODY_BASE = BLOCK.plinthH;
const BODY_TOP = BODY_BASE + BLOCK.bodyH;

/** Lays a plane flat on a block's top, turned so its text reads upright from the isometric camera. */
const FACE_UP: [number, number, number] = [-Math.PI / 2, 0, Math.PI / 4];

type Palette = { plate: string; block: string; edge: string; accent: string; pipe: string; danger: string; warn: string; ink: string; onAccent: string };

/** The board's palette, one per theme, read again whenever the theme switches. */
const DARK: Palette = { plate: "#111317", block: "#1c1f25", edge: "#2b2f37", accent: "#6fc082", pipe: "#4b515b", danger: "#ff6b5e", warn: "#f2b544", ink: "#e9e9e6", onAccent: "#07150a" };
const LIGHT: Palette = { plate: "#ecece7", block: "#ffffff", edge: "#cfcfc8", accent: "#2e6f40", pipe: "#a9aaa4", danger: "#d1453b", warn: "#e3a21a", ink: "#1b1b1d", onAccent: "#f7fcf8" };
const readPalette = () => (isDarkTheme() ? DARK : LIGHT);

/** A soft round light, tinted by each material's colour: the pools under lit blocks. */
let glowTexture: THREE.CanvasTexture | null = null;
function glow() {
  if (glowTexture) return glowTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.45, "rgba(255,255,255,0.35)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(c);
  return glowTexture;
}

/**
 * Loads the tools' logos once; the faces are drawn when they arrive. Each SVG is fetched as text and
 * given an explicit size before it becomes an image: mobile browsers (Safari above all) draw nothing
 * into a canvas from an SVG without a width and height of its own, which left the tiles blank.
 */
function useLogos() {
  const [imgs, setImgs] = React.useState<HTMLImageElement[] | null>(null);
  React.useEffect(() => {
    let live = true;
    const urls: string[] = [];
    const sized = (svg: string) =>
      svg.replace(/<svg\b([^>]*)>/, (_tag, attrs: string) => {
        const clean = attrs.replace(/\s(width|height)="[^"]*"/g, "");
        return `<svg${clean} width="256" height="256">`;
      });
    const load = (src: string) =>
      new Promise<HTMLImageElement>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(img); // a missing logo just leaves the tile plain
        img.src = src;
      });
    Promise.all(
      STAGES.map((s) =>
        fetch(s.logo)
          .then((r) => r.text())
          .then((svg) => {
            const url = URL.createObjectURL(new Blob([sized(svg)], { type: "image/svg+xml" }));
            urls.push(url);
            return load(url);
          })
          .catch(() => load(s.logo)),
      ),
    ).then((all) => live && setImgs(all));
    return () => {
      live = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);
  return imgs;
}

/** A block's top: an app-icon tile with the tool's logo, framed in the stage's status colour. */
function faceTexture(logo: HTMLImageElement | undefined, caption: string, frame: string, ink: string, family: string) {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  // status frame
  g.fillStyle = frame;
  g.beginPath();
  g.roundRect(4, 4, size - 8, size - 8, 40);
  g.fill();
  // the white icon tile
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.roundRect(42, 26, size - 84, size - 84, 30);
  g.fill();
  if (logo && logo.complete) {
    // SVGs without their own width and height report 0 by 0: draw those into the square.
    const box = size - 84 - 40;
    const nw = logo.naturalWidth || 1;
    const nh = logo.naturalHeight || 1;
    const r = Math.min(box / nw, box / nh);
    const w = nw * r;
    const h = nh * r;
    g.drawImage(logo, (size - w) / 2, 26 + (size - 84 - h) / 2, w, h);
  }
  // caption
  g.fillStyle = ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `700 28px ${family}`;
  g.fillText(caption.toUpperCase(), size / 2, size - 30, size - 40);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** A block's side: a small engraved label, like the plate on a rack unit. */
function sideTexture(big: string, small: string, ink: string, muted: string, family: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 168;
  const g = c.getContext("2d")!;
  g.textBaseline = "alphabetic";
  g.fillStyle = muted;
  g.font = "600 24px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  g.fillText(small.toUpperCase(), 20, 44, 216);
  g.fillStyle = ink;
  g.font = `700 54px ${family}`;
  g.fillText(big, 18, 108, 220);
  // vent slots along the bottom
  g.fillStyle = muted;
  g.globalAlpha = 0.45;
  for (let k = 0; k < 6; k++) {
    g.beginPath();
    g.roundRect(22 + k * 22, 132, 12, 6, 3);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function PipelineBoard({
  status,
  sim,
  phase,
}: {
  status: StageStatus[];
  sim: React.MutableRefObject<SimState>;
  phase: Phase;
}) {
  const { tier } = useGL();
  const reduced = usePrefersReducedMotion();
  const size = useThree((s) => s.size);
  const camera = React.useRef<THREE.OrthographicCamera>(null);
  const board = React.useRef<THREE.Group>(null);
  const packet = React.useRef<THREE.Mesh>(null);
  const halo = React.useRef<THREE.PointLight>(null);
  const blocks = React.useRef<(THREE.Group | null)[]>([]);

  const [pal, setPal] = React.useState<Palette>(readPalette);
  React.useEffect(() => {
    const mo = new MutationObserver(() => setPal(readPalette()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  const trail = React.useRef<(THREE.Mesh | null)[]>([]);
  const history = React.useRef<THREE.Vector3[]>([]);

  const geo = React.useMemo(
    () => ({
      plate: new RoundedBoxGeometry(11.2, 0.22, 6.6, 4, 0.2),
      plinth: new RoundedBoxGeometry(BLOCK.plinth, BLOCK.plinthH, BLOCK.plinth, 3, 0.06),
      body: new RoundedBoxGeometry(BLOCK.body, BLOCK.bodyH, BLOCK.body, 4, 0.12),
      strip: new RoundedBoxGeometry(BLOCK.body + 0.03, BLOCK.strip, BLOCK.body + 0.03, 3, 0.05),
      packet: new THREE.SphereGeometry(0.12, 16, 12),
      pipes: Array.from({ length: N - 1 }, (_, k) => new THREE.TubeGeometry(segment(k + 1), 8, 0.045, 8, false)),
    }),
    [],
  );
  React.useEffect(
    () => () => {
      geo.plate.dispose();
      geo.plinth.dispose();
      geo.body.dispose();
      geo.strip.dispose();
      geo.packet.dispose();
      geo.pipes.forEach((g) => g.dispose());
    },
    [geo],
  );

  // Logo tiles, framed by each stage's status.
  const logos = useLogos();
  const faces = React.useMemo(() => {
    const family = getComputedStyle(document.body).fontFamily || "sans-serif";
    return STAGES.map((s, i) => {
      const st = status[i];
      const img = logos?.[i];
      if (st === "ok" || st === "run") return faceTexture(img, s.verb, pal.accent, pal.onAccent, family);
      if (st === "fail") return faceTexture(img, "failed", pal.danger, "#ffffff", family);
      if (st === "rollback") return faceTexture(img, "rollback", pal.warn, "#111111", family);
      return faceTexture(img, s.verb, pal.edge, pal.ink, family);
    });
  }, [status, pal, logos]);
  React.useEffect(() => () => faces.forEach((t) => t.dispose()), [faces]);

  // Side labels: the stage (its number and name) facing right, the tool facing the viewer.
  const sides = React.useMemo(() => {
    const family = getComputedStyle(document.body).fontFamily || "sans-serif";
    const muted = pal === LIGHT ? "#8a8a86" : "#80858f";
    return STAGES.map((s, i) => ({
      stage: sideTexture(s.name, `${String(i + 1).padStart(2, "0")} · stage`, pal.ink, muted, family),
      tool: sideTexture(s.tool.length > 10 ? s.short : s.tool, "tool", pal.ink, muted, family),
    }));
  }, [pal]);
  React.useEffect(
    () => () =>
      sides.forEach((t) => {
        t.stage.dispose();
        t.tool.dispose();
      }),
    [sides],
  );

  const anim = React.useRef({ time: 0, lift: new Float32Array(N), fitW: 0, fitH: 0 });
  const tmp = React.useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const a = anim.current;
    a.time += reduced ? 0 : dt;

    // Fit the board to its slot.
    const cam = camera.current;
    if (cam && (a.fitW !== size.width || a.fitH !== size.height)) {
      // Fit the board: project its corners at zoom 1, then zoom so they fill the slot with a margin.
      a.fitW = size.width;
      a.fitH = size.height;
      cam.zoom = 1;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      let w = 0;
      let h = 0;
      for (const x of [-5.6, 5.6]) for (const z of [-3.3, 3.3]) for (const y of [-0.3, BODY_TOP + 0.5]) {
        tmp.set(x, y, z).project(cam);
        w = Math.max(w, Math.abs(tmp.x));
        h = Math.max(h, Math.abs(tmp.y));
      }
      cam.zoom = Math.min(0.9 / w, 0.78 / h);
      cam.updateProjectionMatrix();
    }

    // A breath of pointer parallax so the board feels physical.
    if (board.current && !reduced) {
      const ry = state.pointer.x * 0.06;
      board.current.rotation.y += (ry - board.current.rotation.y) * Math.min(1, dt * 3);
    }

    // The running stage rises; the others settle.
    const s = sim.current;
    for (let i = 0; i < N; i++) {
      const want = status[i] === "run" ? 0.28 : status[i] === "fail" ? 0.16 : 0;
      a.lift[i] += (want - a.lift[i]) * Math.min(1, dt * 10);
      const g = blocks.current[i];
      if (g) {
        g.position.y = a.lift[i];
        g.position.x = status[i] === "fail" && !reduced ? Math.sin(a.time * 40) * 0.02 : 0;
      }
    }

    // The packet: on the pipe into the running stage (or back towards sync during a rollback),
    // otherwise drifting slowly along the whole line as an idle heartbeat.
    const p = packet.current;
    if (p) {
      let visible = true;
      if (s.running && s.stage >= 0) {
        if (s.reverse) {
          // verify → canary → sync over the rollback
          const u = Math.min(2, s.t * 2);
          if (u < 1) segment(s.stage).getPoint(1 - u, tmp);
          else segment(s.stage - 1).getPoint(2 - u, tmp);
        } else if (s.stage === 0) {
          tmp.copy(nodePos(0)).setY(0.06);
        } else {
          segment(s.stage).getPoint(Math.min(1, s.t / 0.4), tmp);
        }
      } else if (phase === "idle" && !reduced) {
        const u = (a.time * 0.08) % 1;
        const f = u * (N - 1);
        const k = Math.min(N - 2, Math.floor(f));
        segment(k + 1).getPoint(f - k, tmp);
      } else {
        visible = false;
      }
      p.visible = visible;
      if (visible) p.position.set(tmp.x, 0.14, tmp.z);
      const hist = history.current;
      hist.unshift(p.position.clone());
      if (hist.length > 18) hist.length = 18;
      trail.current.forEach((m, k) => {
        if (!m) return;
        const at = hist[(k + 1) * 4];
        m.visible = visible && !!at && !reduced;
        if (at) m.position.copy(at);
      });
      if (halo.current) {
        halo.current.visible = visible && tier === "high";
        halo.current.position.copy(p.position).setY(0.5);
      }
    }
  });

  const pipeLit = (k: number) => {
    // pipe k joins stage k and k + 1
    const to = status[k + 1];
    return to === "ok" || to === "run" || to === "fail" || to === "rollback";
  };
  const packetColor = phase === "rollback" ? pal.warn : pal.accent;

  return (
    <>
      <OrthographicCamera ref={camera} makeDefault position={[7, 8.6, 9]} near={0.1} far={100} zoom={40} onUpdate={(c) => c.lookAt(0, 0, 0)} />
      {/* key light from the right and above, so each block's top, right and front read as three tones */}
      <ambientLight intensity={pal === LIGHT ? 0.95 : 0.75} />
      <directionalLight position={[6, 10, 2.5]} intensity={pal === LIGHT ? 1.7 : 1.3} />
      <directionalLight position={[-6, 4, -5]} intensity={0.3} />

      <group ref={board} position={[0, -0.25, 0]}>
        <mesh geometry={geo.plate} position={[0, -0.12, 0]}>
          <meshStandardMaterial color={pal.plate} roughness={0.75} metalness={0.2} />
        </mesh>
        <gridHelper key={pal.accent} args={[10.6, 34, pal.accent, pal.accent]} position={[0, -0.025, 0]} scale={[1, 1, 0.6]}>
          <lineBasicMaterial attach="material" color={pal.accent} transparent opacity={pal === LIGHT ? 0.14 : 0.09} />
        </gridHelper>

        {geo.pipes.map((g, k) => {
          const lit = pipeLit(k);
          const bad = status[k + 1] === "fail" || status[k + 1] === "rollback";
          const c = bad ? pal.danger : lit ? pal.accent : pal.pipe;
          return (
            <mesh key={k} geometry={g}>
              <meshStandardMaterial color={c} emissive={c} emissiveIntensity={lit ? 0.55 : 0.04} transparent opacity={lit ? 1 : 0.4} />
            </mesh>
          );
        })}

        {STAGES.map((s, i) => {
          const st = status[i];
          const statusColor =
            st === "fail" ? pal.danger : st === "rollback" ? pal.warn : st === "pending" || st === "skipped" ? pal.edge : pal.accent;
          const lit = st !== "pending" && st !== "skipped";
          const half = BLOCK.body / 2 + 0.002;
          const sideY = BODY_BASE + BLOCK.strip + (BLOCK.bodyH - BLOCK.strip) / 2;
          const sideSize: [number, number] = [BLOCK.body * 0.9, (BLOCK.bodyH - BLOCK.strip) * 0.82];
          return (
            <group key={s.id} position={nodePos(i).toArray()}>
              {/* light pooling on the board under a lit block */}
              <mesh position={[0, -0.02, 0]} rotation-x={-Math.PI / 2}>
                <planeGeometry args={[3.4, 3.4]} />
                <meshBasicMaterial
                  map={glow()}
                  color={statusColor}
                  transparent
                  opacity={(st === "run" ? 0.75 : lit ? 0.32 : 0) * (pal === LIGHT ? 0.55 : 1)}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              {/* the plinth stays on the board */}
              <mesh geometry={geo.plinth} position={[0, BLOCK.plinthH / 2, 0]}>
                <meshStandardMaterial color={pal.edge} roughness={0.7} metalness={0.15} />
              </mesh>
              {/* the block lifts off it while its stage runs */}
              <group
                ref={(el) => {
                  blocks.current[i] = el;
                }}
              >
                <mesh geometry={geo.body} position={[0, BODY_BASE + BLOCK.bodyH / 2, 0]}>
                  <meshStandardMaterial color={pal.block} roughness={0.45} metalness={0.1} />
                </mesh>
                {/* status light strip round the foot of the block */}
                <mesh geometry={geo.strip} position={[0, BODY_BASE + BLOCK.strip / 2 + 0.02, 0]}>
                  <meshStandardMaterial
                    color={statusColor}
                    emissive={statusColor}
                    emissiveIntensity={st === "run" ? 1.4 : lit ? 0.7 : 0}
                    roughness={0.4}
                  />
                </mesh>
                {/* labelled sides: the stage to the right, the tool towards the viewer */}
                <mesh position={[half, sideY, 0]} rotation-y={Math.PI / 2}>
                  <planeGeometry args={sideSize} />
                  <meshBasicMaterial map={sides[i].stage} transparent toneMapped={false} />
                </mesh>
                <mesh position={[0, sideY, half]}>
                  <planeGeometry args={sideSize} />
                  <meshBasicMaterial map={sides[i].tool} transparent toneMapped={false} />
                </mesh>
                {/* the tool's app tile on top */}
                <mesh position={[0, BODY_TOP + 0.004, 0]} rotation={FACE_UP}>
                  <planeGeometry args={[1.24, 1.24]} />
                  <meshBasicMaterial map={faces[i]} transparent toneMapped={false} />
                </mesh>
              </group>
            </group>
          );
        })}

        {[0, 1, 2, 3].map((k) => (
          <mesh
            key={k}
            ref={(m) => {
              trail.current[k] = m;
            }}
            geometry={geo.packet}
            scale={0.8 - k * 0.16}
          >
            <meshBasicMaterial color={packetColor} transparent opacity={0.55 - k * 0.12} toneMapped={false} />
          </mesh>
        ))}
        <mesh ref={packet} geometry={geo.packet}>
          <meshStandardMaterial color={packetColor} emissive={packetColor} emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
        <pointLight ref={halo} color={packetColor} intensity={2.2} distance={2.2} decay={2} />
      </group>
    </>
  );
}
