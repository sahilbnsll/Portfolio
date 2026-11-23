"use client";

import * as React from "react";
import * as THREE from "three";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { PerspectiveCamera, useTexture } from "@react-three/drei";
import { useSceneSlot } from "../../Scene3D";
import { isDarkTheme, themeColor } from "../../gl-store";
import type { CarouselMotion } from "./motion";
import { optimizedImageUrl } from "@/lib/image-loader";
import {
  PANEL_H,
  PANEL_W,
  makePanelGeometries,
  makePanelMaterial,
  makeSpotMaterial,
  makeThemeUniforms,
  type PanelMaterial,
  type ThemeUniforms,
} from "./panel";

/** Ring radius and the angle between neighbouring panels. */
const RADIUS = 7;
const STEP = (29 * Math.PI) / 180;
/** How much bigger the front panel is than the rest. */
const FRONT_SCALE = 0.12;
const FOV = 30;

/** The cover's resized copy (the same files next/image serves), at a width that suits a texture. */
export const textureUrl = (src: string, width: number) => optimizedImageUrl(src, width);

type Hover = { on: boolean; x: number; y: number; tiltX: number; tiltY: number; glow: number };

function CarouselScene({
  images,
  motion,
  lowTier,
  onOpen,
  onReady,
}: {
  images: string[];
  motion: CarouselMotion;
  lowTier: boolean;
  onOpen: (index: number) => void;
  onReady: () => void;
}) {
  const slot = useSceneSlot();
  const textures = useTexture(images.map((src) => textureUrl(src, lowTier ? 384 : 640))) as THREE.Texture[];
  const theme = useThemeUniforms();
  const geo = React.useMemo(() => makePanelGeometries(RADIUS), []);
  const hit = React.useMemo(
    () => ({ geo: new THREE.PlaneGeometry(PANEL_W, PANEL_H), mat: new THREE.MeshBasicMaterial({ visible: false }) }),
    [],
  );
  const materials = React.useMemo<PanelMaterial[]>(
    () =>
      textures.map((t) => {
        if (t.colorSpace !== THREE.SRGBColorSpace) {
          t.colorSpace = THREE.SRGBColorSpace;
          t.needsUpdate = true;
        }
        t.anisotropy = lowTier ? 1 : 4;
        return makePanelMaterial(t, theme);
      }),
    [textures, theme, lowTier],
  );
  React.useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  const spot = React.useMemo(() => makeSpotMaterial(theme.uAccent.value), [theme]);
  React.useEffect(() => () => spot.dispose(), [spot]);
  // the covers are in: the stand-in strip under the scene can go
  React.useEffect(() => onReady(), [onReady]);
  React.useEffect(
    () => () => {
      geo.card.dispose();
      geo.reflection.dispose();
      hit.geo.dispose();
      hit.mat.dispose();
    },
    [geo, hit],
  );

  const rings = React.useRef<(THREE.Group | null)[]>([]);
  const lifts = React.useRef<(THREE.Group | null)[]>([]);
  const tilts = React.useRef<(THREE.Group | null)[]>([]);
  const hovers = React.useRef<Hover[]>(images.map(() => ({ on: false, x: 0, y: 0, tiltX: 0, tiltY: 0, glow: 0 })));
  const camera = React.useRef<THREE.PerspectiveCamera>(null);
  const framing = React.useRef({ w: 0, h: 0 });

  // Drag or swipe anywhere on the slot. Vertical swipes stay with the page (touch-action: pan-y),
  // and the wheel is never touched, so it keeps scrolling the page.
  React.useEffect(() => {
    if (!slot) return;
    let startX = 0;
    let startPos = 0;
    let lastX = 0;
    let lastT = 0;
    let speed = 0;
    let id = -1;
    slot.style.cursor = "grab";

    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) motion.moved = true;
      motion.pos = startPos - dx / motion.pxPerPanel;
      motion.target = motion.pos;
      const now = performance.now();
      const dt = Math.max(1, now - lastT) / 1000;
      const v = -(e.clientX - lastX) / motion.pxPerPanel / dt;
      speed = speed * 0.6 + v * 0.4;
      lastX = e.clientX;
      lastT = now;
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      // a pointer that rested before letting go throws nothing
      const still = performance.now() - lastT > 90;
      motion.release(e.type === "pointercancel" || still ? 0 : speed);
      slot.style.cursor = "grab";
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || id !== -1) return;
      if (e.pointerType === "mouse") e.preventDefault(); // no text selection or image drag
      id = e.pointerId;
      startX = lastX = e.clientX;
      lastT = performance.now();
      startPos = motion.pos;
      speed = 0;
      motion.grab();
      if (e.pointerType === "mouse") slot.style.cursor = "grabbing";
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") motion.hover = true;
    };
    const leave = () => {
      motion.hover = false;
      motion.touch();
    };
    slot.addEventListener("pointerdown", down);
    slot.addEventListener("pointerenter", enter);
    slot.addEventListener("pointerleave", leave);
    return () => {
      slot.removeEventListener("pointerdown", down);
      slot.removeEventListener("pointerenter", enter);
      slot.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      slot.style.cursor = "";
      motion.hover = false;
      motion.dragging = false;
    };
  }, [slot, motion]);

  const maxVisible = lowTier ? 1.75 : 2.7;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 20);
    motion.tick(dt, performance.now());

    // Frame the ring for the slot's shape: on a phone the front panel fills most of the width,
    // on a wide screen it is about a third, with two neighbours showing on each side.
    const cam = camera.current;
    const { width, height } = state.size;
    if (cam && width && height && (framing.current.w !== width || framing.current.h !== height)) {
      framing.current = { w: width, h: height };
      const aspect = width / height;
      const share = aspect < 1.6 ? 0.64 : aspect < 1.9 ? 0.5 : 0.42;
      const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      const fitWidth = (PANEL_W * (1 + FRONT_SCALE)) / (share * 2 * t * aspect);
      const fitHeight = (PANEL_H * (1 + FRONT_SCALE) * 1.7) / (2 * t);
      const d = Math.max(fitWidth, fitHeight);
      cam.position.set(0, PANEL_H * 0.62, d);
      cam.lookAt(0, PANEL_H * 0.36, 0);
      const worldWidth = 2 * d * t * aspect;
      motion.pxPerPanel = Math.max(120, (width / worldWidth) * RADIUS * STEP);
    }

    // the floor glow is brightest when a panel rests at the front
    const between = Math.abs(motion.pos - Math.round(motion.pos));
    spot.uniforms.uAlpha.value = theme.uSpotA.value * (1 - Math.min(1, between * 2.2));

    const k = Math.min(1, dt * 9);
    for (let i = 0; i < images.length; i++) {
      const ring = rings.current[i];
      const lift = lifts.current[i];
      const tilt = tilts.current[i];
      const mat = materials[i];
      if (!ring || !lift || !tilt || !mat) continue;
      const off = motion.offset(i, motion.pos + motion.sway);
      const a = Math.abs(off);
      const visible = a < maxVisible;
      ring.visible = visible;
      if (!visible) continue;

      const angle = off * STEP;
      ring.position.set(Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS - RADIUS);
      ring.rotation.y = angle;
      const front = 1 - Math.min(a, 1);
      lift.scale.setScalar(1 + FRONT_SCALE * front * front * (3 - 2 * front));

      // lean toward the pointer while hovered, ease back after
      const h = hovers.current[i];
      const on = h.on && !motion.dragging;
      h.tiltX += ((on ? (h.y - 0.5) * -0.16 : 0) - h.tiltX) * k;
      h.tiltY += ((on ? (h.x - 0.5) * 0.22 : 0) - h.tiltY) * k;
      h.glow += ((on ? 1 : 0) - h.glow) * k;
      tilt.rotation.set(h.tiltX, h.tiltY, 0);

      const u = mat.uniforms;
      u.uDim.value = THREE.MathUtils.smoothstep(a, 0.15, 2.2);
      u.uOpacity.value = 1 - THREE.MathUtils.smoothstep(a, maxVisible - 0.75, maxVisible);
      u.uBias.value = lowTier ? 0 : Math.min(a, 2) * 0.9;
      u.uHover.value = h.glow;
      u.uPointer.value.set((h.x - 0.5) * PANEL_W, (h.y - 0.5) * PANEL_H);
    }
  });

  const onMove = (i: number) => (e: ThreeEvent<PointerEvent>) => {
    if (e.nativeEvent.pointerType !== "mouse" || !e.uv) return;
    const h = hovers.current[i];
    h.on = true;
    h.x = e.uv.x;
    h.y = e.uv.y;
    if (slot && !motion.dragging) slot.style.cursor = "pointer";
  };
  const onOut = (i: number) => () => {
    hovers.current[i].on = false;
    if (slot && !motion.dragging) slot.style.cursor = "grab";
  };
  const onClick = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (motion.moved) return;
    if (Math.abs(motion.offset(i)) < 0.5) onOpen(i);
    else motion.to(i);
  };

  return (
    <>
      <PerspectiveCamera ref={camera} makeDefault fov={FOV} near={0.5} far={60} position={[0, 1, 12]} />
      <mesh material={spot} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0.35]} renderOrder={-2}>
        <planeGeometry args={[PANEL_W * 1.9, PANEL_W * 1.0]} />
      </mesh>
      {materials.map((mat, i) => (
        <group key={i} ref={(el) => void (rings.current[i] = el)} visible={false}>
          <group ref={(el) => void (lifts.current[i] = el)}>
            <mesh geometry={geo.reflection} material={mat} renderOrder={-1} />
            <group ref={(el) => void (tilts.current[i] = el)} position={[0, PANEL_H / 2, 0]}>
              <mesh geometry={geo.card} material={mat} />
              <mesh
                geometry={hit.geo}
                material={hit.mat}
                onPointerMove={onMove(i)}
                onPointerOut={onOut(i)}
                onClick={onClick(i)}
              />
            </group>
          </group>
        </group>
      ))}
    </>
  );
}

/** Page colour, rim and shadow strength for the current theme, re-read when it switches. */
function useThemeUniforms(): ThemeUniforms {
  const theme = React.useMemo(makeThemeUniforms, []);
  React.useEffect(() => {
    const apply = () => {
      const dark = isDarkTheme();
      theme.uBg.value.setStyle(themeColor("--background", dark ? "#0b0f0c" : "#fafaf7"));
      theme.uAccent.value.setStyle(themeColor("--primary", "#2e6f40"));
      theme.uSpotA.value = dark ? 0.32 : 0.14;
      theme.uRim.value.set(dark ? "#ffffff" : "#000000");
      theme.uRimA.value = dark ? 0.16 : 0.1;
      theme.uShadowA.value = dark ? 0.55 : 0.22;
      theme.uReflectA.value = dark ? 0.26 : 0.2;
    };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, [theme]);
  return theme;
}

export default React.memo(CarouselScene);
