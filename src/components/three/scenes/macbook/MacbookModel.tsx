"use client";

import * as React from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useThree } from "@react-three/fiber";

/**
 * A 14" MacBook Pro built from code (no model file): aluminium shell with real reflections from a
 * procedural studio environment, a keyboard drawn to a canvas texture, a glass trackpad and a
 * display plane. Units: the base is 2.2 wide, 1.5 deep; the lid hinges along the back edge.
 *
 * `lid` is the opening, 0 = shut, 1 = fully open (about 103 degrees). `screen` is the display
 * content: a colour for now, later a texture or the live page.
 */

export const W = 2.2;
export const D = 1.5;
const T = 0.045; // base thickness (scaled up a little for readability)
const LID_T = 0.035;

export type MacbookTheme = { alu: string; aluDark: string; mat: string; bg: string };
export const LIGHT: MacbookTheme = { alu: "#c9ccd1", aluDark: "#aeb2b8", mat: "#265538", bg: "#efede8" };
export const DARK: MacbookTheme = { alu: "#7c7f86", aluDark: "#55585e", mat: "#1b3824", bg: "#100f0c" };

function keyboardTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 400;
  const g = c.getContext("2d")!;
  g.fillStyle = "#050506";
  g.fillRect(0, 0, c.width, c.height);
  // six rows like the real layout: function row shorter, space row with half-height arrows
  const rows = [
    { n: 14, h: 0.7 },
    { n: 14, h: 1 },
    { n: 14, h: 1 },
    { n: 13, h: 1 },
    { n: 12, h: 1 },
    { n: 9, h: 1 },
  ];
  const total = rows.reduce((s, r) => s + r.h, 0);
  const gap = 7;
  let y = 14;
  for (const r of rows) {
    const rh = ((c.height - 28 - gap * rows.length) * r.h) / total;
    const kw = (c.width - 28 - gap * (r.n - 1)) / r.n;
    for (let i = 0; i < r.n; i++) {
      const x = 14 + i * (kw + gap);
      g.fillStyle = "#1c1c1e";
      g.beginPath();
      g.roundRect(x, y, kw, rh, 7);
      g.fill();
      g.strokeStyle = "rgba(255,255,255,0.07)";
      g.lineWidth = 1.2;
      g.stroke();
      // a legend dash, so keys read as keys at distance
      g.fillStyle = "rgba(255,255,255,0.5)";
      g.fillRect(x + kw * 0.38, y + rh * 0.48, kw * 0.24, 3);
    }
    y += rh + gap;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function MacbookModel({
  lid,
  theme,
  screen = "#2a5fb0",
  matOpacity = 1,
}: {
  lid: number;
  theme: MacbookTheme;
  screen?: THREE.ColorRepresentation | THREE.Texture;
  matOpacity?: number;
}) {
  const { scene, gl } = useThree();
  const kb = React.useMemo(() => keyboardTexture(), []);

  // A studio environment made in code: soft boxes for the metal to reflect.
  React.useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const prev = scene.environment;
    scene.environment = env;
    return () => {
      scene.environment = prev;
      env.dispose();
      pmrem.dispose();
    };
  }, [scene, gl]);
  React.useEffect(() => () => kb.dispose(), [kb]);

  const alu = React.useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: theme.alu, metalness: 1, roughness: 0.34, clearcoat: 0.15, clearcoatRoughness: 0.5, envMapIntensity: 1.1 }),
    [theme.alu],
  );
  const aluDark = React.useMemo(() => new THREE.MeshPhysicalMaterial({ color: theme.aluDark, metalness: 1, roughness: 0.42, envMapIntensity: 0.9 }), [theme.aluDark]);
  const glass = React.useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#050506", roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 }), []);
  const display = React.useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false });
    if (screen instanceof THREE.Texture) m.map = screen;
    else m.color = new THREE.Color(screen);
    return m;
  }, [screen]);
  const mat = React.useMemo(() => new THREE.MeshStandardMaterial({ color: theme.mat, roughness: 0.85, metalness: 0, transparent: true, opacity: matOpacity }), [theme.mat, matOpacity]);

  const angle = lid * THREE.MathUtils.degToRad(103);
  const LW = W * 0.985;
  const LH = D * 0.97;

  return (
    <group>
      {/* the desk mat */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -T / 2 - 0.004, 0.1]} material={mat} receiveShadow>
        <planeGeometry args={[W * 2.1, D * 2.1]} />
      </mesh>

      {/* base */}
      <RoundedBox args={[W, T, D]} radius={0.035} smoothness={4} material={alu} />
      {/* keyboard well, keys and trackpad */}
      <mesh rotation-x={-Math.PI / 2} position={[0, T / 2 + 0.0015, -D * 0.2]}>
        <planeGeometry args={[W * 0.83, W * 0.83 * (400 / 1024)]} />
        <meshBasicMaterial map={kb} toneMapped={false} />
      </mesh>
      <RoundedBox args={[W * 0.4, 0.004, D * 0.3]} radius={0.02} smoothness={3} position={[0, T / 2 + 0.002, D * 0.27]} material={aluDark} />
      {/* speaker grilles */}
      {[-1, 1].map((s) => (
        <mesh key={s} rotation-x={-Math.PI / 2} position={[s * W * 0.455, T / 2 + 0.0012, -D * 0.2]}>
          <planeGeometry args={[W * 0.05, W * 0.28]} />
          <meshStandardMaterial color="#26272a" roughness={0.7} metalness={0.3} />
        </mesh>
      ))}

      {/* lid: hinged along the back edge of the base. Rotation 0 stands it upright; +90deg lays it
          shut over the base with the screen facing down; fully open leans back about 13deg. */}
      <group position={[0, T / 2, -D / 2 + 0.02]} rotation-x={Math.PI / 2 - angle}>
        <group position={[0, LH / 2, -LID_T / 2]}>
          <RoundedBox args={[LW, LH, LID_T]} radius={0.03} smoothness={4} material={alu} />
          {/* black glass front, then the display */}
          <mesh position={[0, 0, LID_T / 2 + 0.0006]} material={glass}>
            <planeGeometry args={[LW * 0.985, LH * 0.975]} />
          </mesh>
          <mesh position={[0, LH * 0.018, LID_T / 2 + 0.0012]} material={display}>
            <planeGeometry args={[LW * 0.93, (LW * 0.93) / 1.6]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
