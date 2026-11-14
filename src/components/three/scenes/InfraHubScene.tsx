"use client";

import * as React from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { isDarkTheme, themeColor, useGL } from "@/components/three/gl-store";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { HUB_TOOLS } from "./InfraHub";

/** The 3D board of the control plane (src/components/three/scenes/InfraHub.tsx). */

const N = HUB_TOOLS.length;
const RADIUS = 3.2;
const NODE_Y = 0.16;

/** Where each tool sits: a ring around the hub, starting at the back. */
const nodePos = (i: number) => {
  const a = (i / N) * Math.PI * 2 - Math.PI * 0.75;
  return new THREE.Vector3(Math.cos(a) * RADIUS, NODE_Y, Math.sin(a) * RADIUS);
};

/** An orthogonal pipe from the hub to a tool: out along x, then along z, like a routed trace. */
function pipePath(i: number) {
  const end = nodePos(i);
  const y = 0.05;
  const start = new THREE.Vector3(Math.sign(end.x) * 0.95, y, Math.sign(end.z) * 0.35 * (Math.abs(end.z) > 0.5 ? 1 : 0));
  const corner = new THREE.Vector3(end.x, y, start.z);
  const stop = new THREE.Vector3(end.x, y, end.z - Math.sign(end.z - start.z) * 0.42);
  const path = new THREE.CurvePath<THREE.Vector3>();
  path.add(new THREE.LineCurve3(start, corner));
  path.add(new THREE.LineCurve3(corner, stop));
  return path;
}

/** Lays a plane flat on a block's top, turned 45° so its text reads upright from the isometric camera. */
const FACE_UP: [number, number, number] = [-Math.PI / 2, 0, Math.PI / 4];

/** A block's printed top: a bold name with a small caption, drawn on a canvas. */
function faceTexture(title: string, caption: string, ink: string, panel: string, family: string) {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = panel;
  g.beginPath();
  g.roundRect(8, 8, size - 16, size - 16, 30);
  g.fill();
  g.fillStyle = ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  let px = 92;
  do {
    g.font = `700 ${px}px ${family}`;
    px -= 4;
  } while (g.measureText(title).width > size - 44 && px > 30);
  g.fillText(title, size / 2, size / 2 - 14);
  g.globalAlpha = 0.75;
  g.font = `600 24px ${family}`;
  g.fillText(caption.toUpperCase(), size / 2, size / 2 + 52, size - 40);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function HubScene({ active }: { active: number }) {
  const { tier } = useGL();
  const reduced = usePrefersReducedMotion();
  const size = useThree((s) => s.size);
  const camera = React.useRef<THREE.OrthographicCamera>(null);
  const board = React.useRef<THREE.Group>(null);
  const packetsRef = React.useRef<THREE.InstancedMesh>(null);
  const hubTop = React.useRef<THREE.MeshStandardMaterial>(null);

  const geo = React.useMemo(
    () => ({
      plate: new RoundedBoxGeometry(9.2, 0.18, 9.2, 4, 0.18),
      hub: new RoundedBoxGeometry(1.9, 0.42, 1.9, 4, 0.14),
      hubTop: new RoundedBoxGeometry(1.5, 0.08, 1.5, 3, 0.06),
      node: new RoundedBoxGeometry(0.84, 0.3, 0.84, 3, 0.1),
      packet: new THREE.BoxGeometry(0.09, 0.09, 0.09),
    }),
    [],
  );
  React.useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const pipes = React.useMemo(() => HUB_TOOLS.map((_, i) => pipePath(i)), []);
  const pipeGeos = React.useMemo(
    () => pipes.map((p) => new THREE.TubeGeometry(p as unknown as THREE.Curve<THREE.Vector3>, 40, 0.025, 6, false)),
    [pipes],
  );
  React.useEffect(() => () => pipeGeos.forEach((g) => g.dispose()), [pipeGeos]);

  // Theme colours, re-read on every theme switch.
  const readColors = () => {
    const dark = isDarkTheme();
    return {
      plate: themeColor("--card", dark ? "#111114" : "#fbfbf9"),
      block: themeColor("--popover", dark ? "#18181c" : "#ffffff"),
      edge: themeColor("--border", dark ? "#24242a" : "#dcdcd7"),
      accent: themeColor("--primary", dark ? "#6fc082" : "#2e6f40"),
      pipe: themeColor("--muted-foreground", dark ? "#a3a3ab" : "#4a4a50"),
    };
  };
  const [colors, setColors] = React.useState(readColors);
  React.useEffect(() => {
    const apply = () => setColors(readColors());
    const mo = new MutationObserver(apply);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The printed faces: one small canvas per block, in the page's own typeface.
  const faces = React.useMemo(() => {
    const family = getComputedStyle(document.body).fontFamily || "sans-serif";
    return {
      hub: faceTexture("SB", "platform", colors.block, colors.accent, family),
      tools: HUB_TOOLS.map((t, i) =>
        i === active
          ? faceTexture(t.short, t.role, colors.block, colors.accent, family)
          : faceTexture(t.short, t.role, colors.pipe, colors.edge, family),
      ),
    };
  }, [colors, active]);
  React.useEffect(() => () => [faces.hub, ...faces.tools].forEach((tx) => tx.dispose()), [faces]);

  // Packets: a few per pipe, running hub to tool. The active pipe runs brighter and faster.
  const PER = tier === "high" ? 3 : 2;
  const dummy = React.useMemo(() => new THREE.Object3D(), []);
  const lights = React.useRef(new Float32Array(N)); // eased highlight per tool
  const t0 = React.useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    t0.current += reduced ? 0 : dt;
    const t = t0.current;

    // Fit the board to the slot: an orthographic zoom that keeps the whole ring in view.
    const cam = camera.current;
    if (cam) {
      const fit = Math.min(size.width, size.height * 1.25) / 10.4;
      if (Math.abs(cam.zoom - fit) > 1e-3) {
        cam.zoom = fit;
        cam.updateProjectionMatrix();
      }
    }

    // A slow drift and a breath of pointer parallax, so the board feels alive without spinning.
    if (board.current) {
      const px = reduced ? 0 : state.pointer.x * 0.05;
      board.current.rotation.y += ((reduced ? 0 : Math.sin(t * 0.15) * 0.08) + px - board.current.rotation.y) * Math.min(1, dt * 3);
    }

    for (let i = 0; i < N; i++) {
      const want = i === active ? 1 : 0;
      lights.current[i] += (want - lights.current[i]) * Math.min(1, dt * 8);
    }

    if (hubTop.current) hubTop.current.emissiveIntensity = 0.9 + (reduced ? 0 : Math.sin(t * 2.2) * 0.25);

    const mesh = packetsRef.current;
    if (mesh) {
      let k = 0;
      for (let i = 0; i < N; i++) {
        const speed = 0.22 + lights.current[i] * 0.3;
        for (let j = 0; j < PER; j++) {
          const u = reduced ? (j + 0.5) / PER : (t * speed + j / PER + i * 0.137) % 1;
          pipes[i].getPointAt(u, dummy.position);
          dummy.position.y += 0.04;
          const s = 0.7 + lights.current[i] * 0.9;
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          mesh.setMatrixAt(k++, dummy.matrix);
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <OrthographicCamera ref={camera} makeDefault position={[8, 8.4, 8]} near={0.1} far={100} zoom={40} onUpdate={(c) => c.lookAt(0, 0, 0)} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 9, 3]} intensity={1.15} />
      <directionalLight position={[-6, 4, -5]} intensity={0.35} />

      <group ref={board} position={[0, -0.3, 0]}>
        {/* the board */}
        <mesh geometry={geo.plate} position={[0, -0.1, 0]}>
          <meshStandardMaterial color={colors.plate} roughness={0.9} />
        </mesh>
        <gridHelper key={colors.edge} args={[8.6, 18, colors.edge, colors.edge]} position={[0, 0.002, 0]} />

        {/* the hub, its top printed with the name like a chip's lid */}
        <mesh geometry={geo.hub} position={[0, 0.21, 0]}>
          <meshStandardMaterial color={colors.block} roughness={0.55} metalness={0.1} />
        </mesh>
        <mesh geometry={geo.hubTop} position={[0, 0.44, 0]}>
          <meshStandardMaterial ref={hubTop} color={colors.accent} emissive={colors.accent} emissiveIntensity={0.9} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.486, 0]} rotation={FACE_UP}>
          <planeGeometry args={[1.36, 1.36]} />
          <meshBasicMaterial map={faces.hub} transparent toneMapped={false} />
        </mesh>

        {/* pipes */}
        {pipeGeos.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshStandardMaterial
              color={i === active ? colors.accent : colors.pipe}
              emissive={i === active ? colors.accent : colors.pipe}
              emissiveIntensity={i === active ? 0.6 : 0.05}
              transparent
              opacity={i === active ? 1 : 0.45}
            />
          </mesh>
        ))}

        {/* packets of light */}
        <instancedMesh ref={packetsRef} args={[geo.packet, undefined, N * PER]} frustumCulled={false}>
          <meshStandardMaterial color={colors.accent} emissive={colors.accent} emissiveIntensity={1.4} />
        </instancedMesh>

        {/* the tools: each block's top carries its name; the chosen one rises and lights up */}
        {HUB_TOOLS.map((t, i) => {
          const p = nodePos(i);
          const lift = i === active ? 0.12 : 0;
          return (
            <group key={t.id} position={p.toArray()}>
              <mesh geometry={geo.node} position={[0, lift, 0]}>
                <meshStandardMaterial color={colors.block} roughness={0.6} />
              </mesh>
              <mesh position={[0, lift + 0.152, 0]} rotation={FACE_UP}>
                <planeGeometry args={[0.74, 0.74]} />
                <meshBasicMaterial map={faces.tools[i]} transparent toneMapped={false} />
              </mesh>
            </group>
          );
        })}
      </group>
    </>
  );
}
