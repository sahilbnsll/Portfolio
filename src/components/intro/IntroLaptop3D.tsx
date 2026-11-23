"use client";

import * as React from "react";
import * as THREE from "three";
import { Canvas, invalidate, useFrame, useThree } from "@react-three/fiber";
import dynamic from "next/dynamic";
import { useGLTF } from "@react-three/drei";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MacScreen } from "./MacScreen";
import Laptop from "./Laptop";
import "./mac-screen.css";
import { detectGLTier } from "@/components/three/gl-store";
import { clamp01, ease, lerp, matrix3dFor } from "@/components/three/scenes/macbook/introMath";

/**
 * The home page's opening laptop, drawn by Three.js from the real MacBook Pro 14" model
 * (public/models/macbook-pro-14.glb, meshopt-compressed to about 1 MB).
 *
 * The scroll story is unchanged and still driven by macbook-intro.css and the live page itself; this
 * layer only replaces the laptop's body:
 *  - the lid, the pose and the camera follow the same scroll timeline (in vh) as the CSS version did;
 *  - the macOS screen (MacScreen, DOM) is pinned to the 3D display every frame with a matrix3d, so
 *    its scroll-driven animations, the pointer and the live page keep working untouched;
 *  - once the camera levels out (152vh) the display lands exactly on the rectangle that
 *    src/lib/intro.ts measured, so everything after that (Safari window, zoom, page hand-over) is
 *    the same CSS as before.
 * The 3D layer takes over from the CSS laptop only once the model has loaded (html.mb-3d).
 */

const MODEL = "/models/macbook-pro-14.glb";
const LID_NAME = "RcexTyyhpuJYATQ"; // the lid group inside the model
const DISPLAY_NAME = "tfTbkkzhxqpKRgC"; // its emissive display glass
const LID_SHUT_DEG = 111; // lid angle about the hinge when shut (0 = fully open)
const HINGE_LIFT = 0.0085; // the hinge sits on the base top, a little above the lid's lowest point
const FOV = 20;

const px = (name: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return new THREE.ShapeGeometry(s, 8);
}
const MAT_GEOMETRY = roundedRect(0.42, 0.28, 0.025);

type Geo = { sx: number; sy: number; sw: number; sh: number; lidH: number; vh: number; W: number; H: number };
function readGeo(): Geo {
  const bezel = px("--mb-bezel");
  return {
    sx: px("--mb-lid-x") + bezel,
    sy: px("--mb-lid-y") + bezel,
    sw: px("--mb-sw"),
    sh: px("--mb-sh"),
    lidH: px("--mb-lid-h"),
    vh: px("--mb-vh") || window.innerHeight,
    W: document.documentElement.clientWidth,
    H: window.innerHeight,
  };
}

/** The silver finish for the light theme; the model itself is Space Black. */
function tint(root: THREE.Object3D, dark: boolean, originals: Map<THREE.Material, THREE.Color>) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m || !m.color) return;
    if (!originals.has(m)) originals.set(m, m.color.clone());
    const c = originals.get(m)!;
    const lum = (c.r + c.g + c.b) / 3;
    // aluminium: the mid-dark metal parts (linear 0.07 to 0.12)
    if (lum > 0.07 && lum < 0.12 && m.metalness > 0.5) m.color.copy(dark ? c : new THREE.Color(0.55, 0.56, 0.59));
  });
}

type Mode = "intro" | "outro";

function Rig({ screenEl, onReady, mode }: { screenEl: React.RefObject<HTMLDivElement>; onReady: () => void; mode: Mode }) {
  const { scene: shared } = useGLTF(MODEL, false, true) as unknown as { scene: THREE.Group };
  // Each canvas (intro, outro) needs its own copy of the scene graph; geometry and textures are shared.
  const root = React.useMemo(() => shared.clone(true), [shared]);
  const { gl, camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const pivot = React.useRef<THREE.Group | null>(null);
  const display = React.useRef<{ local: THREE.Vector3[]; center: THREE.Vector3; normal: THREE.Vector3; width: number } | null>(null);
  const matRef = React.useRef<THREE.MeshStandardMaterial>(null);
  const matMesh = React.useRef<THREE.Mesh>(null);
  const originals = React.useRef(new Map<THREE.Material, THREE.Color>());
  const geoKey = React.useRef("");
  const geo = React.useRef<Geo | null>(null);

  // One-off: put the lid on a hinge, and find the display quad in the lid's own space.
  React.useEffect(() => {
    const lid = root.getObjectByName(LID_NAME);
    const glass = root.getObjectByName(DISPLAY_NAME) as THREE.Mesh | undefined;
    if (!lid || !glass) return;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(lid);
    // The desk mat is centred under the base (the shut laptop's footprint), not under the world origin.
    const baseBox = new THREE.Box3();
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (let a: THREE.Object3D | null = o; a; a = a.parent) if (a === lid) return;
      baseBox.expandByObject(mesh);
    });
    if (!baseBox.isEmpty() && matMesh.current) {
      const c = baseBox.getCenter(new THREE.Vector3());
      matMesh.current.position.set(c.x, -0.0105, c.z - 0.014); // a touch back: the near edge looks larger in perspective
    }
    const p = new THREE.Group();
    p.position.set(0, box.min.y + HINGE_LIFT, box.max.z);
    root.parent?.add(p);
    p.attach(lid);
    pivot.current = p;
    p.updateMatrixWorld(true);

    // The display's four corners at rest (lid open), from its local bounding box.
    glass.geometry.computeBoundingBox();
    const bb = glass.geometry.boundingBox!;
    const size = bb.getSize(new THREE.Vector3());
    const axes = [0, 1, 2].sort((a, b) => size.getComponent(a) - size.getComponent(b)); // thin axis first
    const [thin, a1, a2] = axes;
    const mid = bb.getCenter(new THREE.Vector3());
    const out: THREE.Vector3[] = [];
    // The glass slab can lean inside its bounding box, so fit its plane (thin = c0 + c1*a1 + c2*a2)
    // to the vertices instead of assuming it sits flat at the box's middle.
    const pos = glass.geometry.getAttribute("position");
    let n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0, st = 0, sat = 0, sbt = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getComponent(i, a1), y = pos.getComponent(i, a2), z = pos.getComponent(i, thin);
      n++; sa += x; sb += y; saa += x * x; sbb += y * y; sab += x * y; st += z; sat += x * z; sbt += y * z;
    }
    const M = new THREE.Matrix3().set(n, sa, sb, sa, saa, sab, sb, sab, sbb);
    const det = M.determinant();
    let c0 = mid.getComponent(thin), c1 = 0, c2 = 0;
    if (Math.abs(det) > 1e-18) {
      const inv = M.clone().invert();
      const e = inv.elements; // column-major
      c0 = e[0] * st + e[3] * sat + e[6] * sbt;
      c1 = e[1] * st + e[4] * sat + e[7] * sbt;
      c2 = e[2] * st + e[5] * sat + e[8] * sbt;
    }
    for (const s1 of [-1, 1]) {
      for (const s2 of [-1, 1]) {
        const v = mid.clone();
        const u1 = mid.getComponent(a1) + (s1 * size.getComponent(a1)) / 2;
        const u2 = mid.getComponent(a2) + (s2 * size.getComponent(a2)) / 2;
        v.setComponent(a1, u1);
        v.setComponent(a2, u2);
        v.setComponent(thin, c0 + c1 * u1 + c2 * u2);
        out.push(glass.localToWorld(v));
      }
    }
    // order: top-left, top-right, bottom-right, bottom-left by world x, y at rest
    out.sort((a, b) => b.y - a.y);
    const [t1, t2] = out.slice(0, 2).sort((a, b) => a.x - b.x);
    const [b1, b2] = out.slice(2).sort((a, b) => a.x - b.x);
    const corners = [t1, t2, b2, b1];
    const center = corners.reduce((s, c) => s.add(c), new THREE.Vector3()).multiplyScalar(0.25);
    const normal = new THREE.Vector3().crossVectors(corners[1].clone().sub(corners[0]), corners[3].clone().sub(corners[0])).normalize();
    if (normal.z < 0) normal.negate(); // facing the viewer
    void thin;
    display.current = {
      local: corners.map((c) => p.worldToLocal(c.clone())),
      center,
      normal,
      width: corners[0].distanceTo(corners[1]),
    };
    glass.material = new THREE.MeshBasicMaterial({ color: "#000" }); // the DOM screen covers it; black behind
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    onReady();
  }, [root, gl, scene, onReady]);

  // Theme: Space Black in dark, silver in light.
  React.useEffect(() => {
    const apply = () => {
      const dark = document.documentElement.classList.contains("dark");
      tint(root, dark, originals.current);
      if (matRef.current) matRef.current.color.set(dark ? "#1b3824" : "#265538");
      invalidate();
    };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, [root]);

  // Render on scroll and resize only; the loop sleeps otherwise.
  React.useEffect(() => {
    const on = () => invalidate();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  useFrame(() => {
    const p = pivot.current;
    const d = display.current;
    if (!p || !d) return;
    const key = document.documentElement.dataset.mbSize || "";
    if (key !== geoKey.current || !geo.current) {
      geoKey.current = key;
      geo.current = readGeo();
    }
    const g = geo.current;
    if (!g.sw) return;
    const v = (window.scrollY / g.vh) * 100; // scroll, in vh
    let lid: number; // 0 shut, 1 open
    let pose: number; // 0 pulled back and lifted, 1 settled
    let level: number; // 0 camera tilted down, 1 level
    let matOpacity: number;
    if (mode === "intro") {
      // The same timeline as macbook-intro.css
      lid = ease(clamp01(v / 95)); // lid: 0 to 95vh
      pose = ease(clamp01(v / 110)); // laptop pose: 0 to 110vh
      level = ease(clamp01((v - 128) / 24)); // camera levels out: 128 to 152vh
      matOpacity = 1 - clamp01((v - 140) / 70); // the desk mat fades away: 140 to 210vh
    } else {
      // The outro plays it backwards, measured from --mb-o (220vh before the end of the scroll)
      const maxScroll = document.documentElement.scrollHeight - g.H;
      const u = ((window.scrollY - (maxScroll - 2.2 * g.vh)) / g.vh) * 100;
      lid = 1 - ease(clamp01((u - 124) / 57));
      pose = 1 - ease(clamp01((u - 115) / 66));
      level = 1 - ease(clamp01((u - 92) / 14));
      matOpacity = clamp01((u - 110) / 50);
    }
    p.rotation.x = THREE.MathUtils.degToRad(LID_SHUT_DEG * (1 - lid));

    // Camera: orbits the display's centre, looking along its normal at the end
    const psiEnd = Math.asin(THREE.MathUtils.clamp(d.normal.y, -1, 1));
    const psi = psiEnd * pose * level + THREE.MathUtils.degToRad(40) * (1 - pose) + THREE.MathUtils.degToRad(14) * (1 - level);
    const f = g.H / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const distEnd = (d.width * f) / g.sw; // display width = sw px when level
    // Pulled back early on, so the open lid never runs off the top of the window
    const dist = distEnd / lerp(0.68, 1, mode === "intro" ? clamp01(v / 110) : pose);
    cam.fov = FOV;
    cam.aspect = g.W / g.H;
    cam.near = 0.01;
    cam.far = 20;
    cam.position.set(d.center.x, d.center.y + Math.sin(psi) * dist, d.center.z + Math.cos(psi) * dist);
    cam.up.set(0, 1, 0);
    cam.lookAt(d.center);
    // Where the display's centre should sit on screen: lifted at first (like the CSS pose), then its rectangle
    const tx = g.sx + g.sw / 2;
    const ty = g.sy + g.sh / 2 - 0.64 * g.lidH * (1 - pose) * 0.7;
    cam.setViewOffset(g.W, g.H, -(tx - g.W / 2), -(ty - g.H / 2), g.W, g.H);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    p.updateMatrixWorld(true);

    // Pin the DOM screen onto the display
    const el = screenEl.current;
    if (el) {
      const pts = d.local.map((c) => {
        const w = c.clone().applyMatrix4(p.matrixWorld).project(cam);
        return [((w.x + 1) / 2) * g.W, ((1 - w.y) / 2) * g.H] as [number, number];
      }) as [[number, number], [number, number], [number, number], [number, number]];
      const m = matrix3dFor(g.sw, g.sh, pts);
      // Facing the viewer? (the winding of the projected quad)
      const area = (pts[1][0] - pts[0][0]) * (pts[3][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[3][0] - pts[0][0]);
      const open = lid > 0.9 && area > 0;
      el.style.transform = m ?? "none";
      el.style.opacity = open ? String(clamp01((lid - 0.9) / 0.1)) : "0";
    }
    if (matRef.current) matRef.current.opacity = matOpacity;
  });

  return (
    <>
      <primitive object={root} />
      {/* the desk mat: a rounded leather rectangle a little larger than the laptop */}
      <mesh ref={matMesh} rotation-x={-Math.PI / 2} position={[0, -0.0105, 0.012]} geometry={MAT_GEOMETRY}>
        <meshStandardMaterial ref={matRef} color="#265538" roughness={0.9} transparent />
      </mesh>
      <directionalLight position={[0.4, 1, 0.8]} intensity={1.1} />
    </>
  );
}

// The CSS laptop's stylesheet, fetched only if this switches to it.
const FallbackStyles = dynamic(() => import("./MacbookFallbackStyles"), { ssr: false });

/** The 3D laptop and its pinned macOS screen. Falls back to the CSS laptop (rendered alongside) until
 *  the model is ready, and for good where WebGL is unavailable. */
export default function IntroLaptop3D({ mode = "intro" }: { mode?: Mode }) {
  const [wanted, setWanted] = React.useState(false);
  const [tier, setTier] = React.useState<"off" | "low" | "high">("low");
  const [ready, setReady] = React.useState(false);
  const [fallbackStyles, setFallbackStyles] = React.useState(false);
  const screenEl = React.useRef<HTMLDivElement>(null);
  const onReady = React.useCallback(() => setReady(true), []);

  React.useEffect(() => {
    // The 3D laptop needs WebGL; the CSS laptop is the fallback when it is off or the model is late.
    const t = detectGLTier();
    setTier(t);
    const want = t !== "off";
    setWanted(want);
    const css = mode === "intro" ? "mb-css" : "mb-css-out";
    const root = document.documentElement;
    // Switching to the CSS laptop: load its stylesheet (not part of the 3D path) and show it. Only
    // where the laptop scene runs at all (wide screens, motion allowed; macbook-intro.css).
    const fallback = () => {
      if (!window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)").matches) return;
      setFallbackStyles(true);
      root.classList.add(css);
    };
    if (!want) fallback();
    const lateFallback = () => {
      if (!root.classList.contains(mode === "intro" ? "mb-3d" : "mb-3d-out")) fallback();
    };
    const late = window.setTimeout(lateFallback, 15000);
    // The loading curtain asks for it when it cannot wait any longer (IntroLoader), so it never
    // lifts onto an empty desk.
    window.addEventListener("mb:fallback", lateFallback);
    return () => {
      window.clearTimeout(late);
      window.removeEventListener("mb:fallback", lateFallback);
      root.classList.remove(css);
    };
  }, [mode]);
  React.useEffect(() => {
    const cls = mode === "intro" ? "mb-3d" : "mb-3d-out";
    document.documentElement.classList.toggle(cls, wanted && ready);
    return () => document.documentElement.classList.remove(cls);
  }, [wanted, ready, mode]);

  // The CSS laptop, only once switched to it: a sibling of this layer, since the scene CSS addresses
  // it as the overlay's direct child.
  const cssLaptop = fallbackStyles ? (
    <>
      <FallbackStyles />
      <Laptop id={mode === "intro" ? "mb-in" : "mb-out"} />
    </>
  ) : null;
  if (!wanted) return cssLaptop;
  return (
    <>
      {cssLaptop}
      <div className="mb3-layer" data-ready={ready}>
        <Canvas
          frameloop="demand"
          // Measure the canvas by its layout size: the overlay is scaled by CSS (the final zoom), and a
          // measure that included the scale would resize the drawing buffer mid-zoom.
          resize={{ offsetSize: true, scroll: false }}
          // Phones and slower machines draw at up to 1.5x: the laptop stays sharp at that size and each
          // frame of the scroll costs about half the pixels.
          dpr={[1, tier === "high" ? 2 : 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          camera={{ fov: FOV, near: 0.01, far: 20 }}
          style={{ position: "absolute", inset: 0 }}
        >
          <React.Suspense fallback={null}>
            <Rig screenEl={screenEl} onReady={onReady} mode={mode} />
          </React.Suspense>
        </Canvas>
        {/* The macOS screen: laid out flat at the display's final size, then bent onto the 3D display */}
        <div ref={screenEl} className="mb3-screen">
          <div className="mb-display" style={{ left: 0, top: 0 }}>
            <MacScreen />
            <div className="mb-screen-off" />
            <div className="mb-glare" />
          </div>
        </div>
      </div>
    </>
  );
}

