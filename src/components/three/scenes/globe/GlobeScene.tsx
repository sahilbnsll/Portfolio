"use client";

import * as React from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useSceneSlot } from "../../Scene3D";
import { isDarkTheme, themeColor, useGL } from "../../gl-store";
import { HOME, REMOTE, buildArcs, buildDots, buildMarkers, toVec } from "./geo";
import * as S from "./shaders";

const D2R = Math.PI / 180;
const REST_YAW = -HOME.lon * D2R;
const REST_TILT = 0.36; // India a little above the middle, more of the north in view
const FIT = 5.1; // camera distance that fits the globe and its glow in a square slot
const INTRO = 3.4; // seconds the opening spin takes to settle on India
const YAW_LIMIT = 1.7;
const PITCH_MIN = -0.5;
const PITCH_MAX = 0.55;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export default function GlobeScene() {
  const slot = useSceneSlot();
  const reduced = usePrefersReducedMotion();
  const { tier } = useGL();
  const gl = useThree((s) => s.gl);
  const camera = React.useRef<THREE.PerspectiveCamera>(null);
  const globe = React.useRef<THREE.Group>(null);
  const markers = React.useRef<THREE.InstancedMesh>(null);

  const low = tier !== "high";
  const seeds = React.useMemo(() => REMOTE.map((_, i) => (i * 0.37 + 0.11) % 1), []);
  const dots = React.useMemo(() => buildDots(low ? 58 : 96), [low]);
  const arcs = React.useMemo(() => buildArcs(seeds, 0.0048), [seeds]);
  const marks = React.useMemo(() => buildMarkers(seeds), [seeds]);

  const u = React.useMemo(
    () => ({
      dots: {
        uHalfH: { value: 200 },
        uDot: { value: 0.017 },
        uHome: { value: toVec(HOME.lat, HOME.lon) },
        uLand: { value: new THREE.Color() },
        uSea: { value: new THREE.Color() },
        uHot: { value: new THREE.Color() },
        uLandA: { value: 0.9 },
        uSeaA: { value: 0.12 },
      },
      body: {
        uBody: { value: new THREE.Color() },
        uRim: { value: new THREE.Color() },
        uBodyA: { value: 0.9 },
        uRimA: { value: 0.5 },
        uShade: { value: 0.05 },
      },
      halo: {
        uCenter: { value: new THREE.Vector3(0, 0, -FIT) },
        uGlow: { value: new THREE.Color() },
        uGlowA: { value: 0.6 },
        uSpread: { value: 0.18 },
      },
      arcs: {
        uTime: { value: 0 },
        uMotion: { value: 1 },
        uReveal: { value: 0 },
        uBaseA: { value: 0.2 },
        uColor: { value: new THREE.Color() },
        uHead: { value: new THREE.Color() },
      },
      marks: {
        uTime: { value: 0 },
        uMotion: { value: 1 },
        uReveal: { value: 0 },
        uColor: { value: new THREE.Color() },
        uCore: { value: new THREE.Color() },
        uGlowA: { value: 0.5 },
      },
    }),
    [],
  );
  // Shared clocks: arcs and markers read the same values so arrivals line up.
  u.marks.uTime = u.arcs.uTime;
  u.marks.uReveal = u.arcs.uReveal;
  u.marks.uMotion = u.arcs.uMotion;

  // Theme colours, re-read whenever <html>'s class changes.
  React.useEffect(() => {
    const apply = () => {
      const dark = isDarkTheme();
      const primary = themeColor("--primary", dark ? "#6fc082" : "#2e6f40");
      const fg = themeColor("--foreground", dark ? "#efeeeb" : "#1c1b15");
      const card = themeColor("--card", dark ? "#171613" : "#fefdfc");
      const white = new THREE.Color("#ffffff");
      const ink = new THREE.Color(fg);
      const accent = new THREE.Color(primary);

      u.dots.uLand.value.copy(accent);
      if (dark) u.dots.uLand.value.lerp(white, 0.12);
      else u.dots.uLand.value.offsetHSL(0, 0.04, 0.07);
      u.dots.uSea.value.copy(ink);
      u.dots.uHot.value.copy(accent).lerp(dark ? white : ink, dark ? 0.5 : 0.35);
      u.dots.uLandA.value = dark ? 0.92 : 0.86;
      u.dots.uSeaA.value = dark ? 0.11 : 0.09;

      u.body.uBody.value.setStyle(card);
      if (dark) u.body.uBody.value.lerp(accent, 0.03);
      u.body.uRim.value.copy(accent);
      u.body.uBodyA.value = dark ? 0.94 : 0.92;
      u.body.uRimA.value = dark ? 0.38 : 0.2;
      u.body.uShade.value = 0.05;

      u.halo.uGlow.value.copy(accent);
      u.halo.uGlowA.value = dark ? 0.36 : 0.2;

      u.arcs.uColor.value.copy(accent).lerp(white, dark ? 0.1 : 0);
      u.arcs.uHead.value.copy(accent).lerp(white, dark ? 0.75 : 0.25);
      u.arcs.uBaseA.value = dark ? 0.22 : 0.34;

      u.marks.uColor.value.copy(accent);
      u.marks.uCore.value.copy(accent).lerp(dark ? white : ink, dark ? 0.7 : 0.35);
      u.marks.uGlowA.value = dark ? 0.55 : 0.4;
    };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, [u]);

  React.useEffect(() => {
    const m = markers.current;
    if (!m) return;
    marks.mats.forEach((mat, i) => m.setMatrixAt(i, mat));
    m.instanceMatrix.needsUpdate = true;
  }, [marks]);

  React.useEffect(
    () => () => {
      dots.dispose();
    },
    [dots],
  );
  React.useEffect(
    () => () => {
      arcs.dispose();
      marks.geo.dispose();
    },
    [arcs, marks],
  );

  // Spin state: the yaw and pitch offsets from the resting view, and their speeds.
  const spin = React.useRef({
    yaw: 0,
    pitch: 0,
    vYaw: 0,
    vPitch: 0,
    dragging: false,
    released: 0,
    x: 0,
    y: 0,
    t: 0,
    clock: 0,
    started: false,
    touched: false,
  });

  // Drag to spin. The scene canvas ignores the pointer, so this listens on the slot. Touch keeps
  // vertical page scrolling (pan-y) and only spins sideways.
  React.useEffect(() => {
    if (!slot) return;
    const s = spin.current;
    const prevCursor = slot.style.cursor;
    const prevTouch = slot.style.touchAction;
    slot.style.cursor = "grab";
    slot.style.touchAction = "pan-y";
    const perPx = () => 2.6 / Math.max(160, slot.clientHeight);

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      s.dragging = true;
      s.touched = true;
      s.x = e.clientX;
      s.y = e.clientY;
      s.t = performance.now();
      s.vYaw = 0;
      s.vPitch = 0;
      slot.setPointerCapture(e.pointerId);
      slot.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      if (!s.dragging) return;
      const now = performance.now();
      const dt = Math.max(1, now - s.t) / 1000;
      const k = perPx();
      const dx = (e.clientX - s.x) * k;
      const dy = e.pointerType === "mouse" ? (e.clientY - s.y) * k * 0.6 : 0;
      // Past the limits the globe still gives a little, like a rubber band.
      const give = (v: number, lo: number, hi: number) => (v < lo || v > hi ? 0.3 : 1);
      s.yaw += dx * give(s.yaw, -YAW_LIMIT, YAW_LIMIT);
      s.pitch += dy * give(s.pitch, PITCH_MIN, PITCH_MAX);
      s.vYaw = s.vYaw * 0.6 + (dx / dt) * 0.4;
      s.vPitch = s.vPitch * 0.6 + (dy / dt) * 0.4;
      s.x = e.clientX;
      s.y = e.clientY;
      s.t = now;
    };
    const up = (e: PointerEvent) => {
      if (!s.dragging) return;
      s.dragging = false;
      s.released = s.clock;
      if (performance.now() - s.t > 80) {
        s.vYaw = 0;
        s.vPitch = 0;
      }
      if (slot.hasPointerCapture(e.pointerId)) slot.releasePointerCapture(e.pointerId);
      slot.style.cursor = "grab";
    };
    slot.addEventListener("pointerdown", down);
    slot.addEventListener("pointermove", move);
    slot.addEventListener("pointerup", up);
    slot.addEventListener("pointercancel", up);
    return () => {
      slot.removeEventListener("pointerdown", down);
      slot.removeEventListener("pointermove", move);
      slot.removeEventListener("pointerup", up);
      slot.removeEventListener("pointercancel", up);
      slot.style.cursor = prevCursor;
      slot.style.touchAction = prevTouch;
    };
  }, [slot]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = spin.current;
    s.clock += dt;
    const motion = !reduced;

    // Opening: the globe turns in from the west and settles facing India, then breathes gently.
    const intro = motion ? Math.min(1, s.clock / INTRO) : 1;
    const target = -2.4 * (1 - easeOut(intro)) + (motion ? Math.sin(s.clock * 0.2) * 0.08 * intro : 0);

    if (!s.started) {
      // Start where the opening spin begins, so the first frame doesn't jump.
      s.started = true;
      s.yaw = target;
    }

    if (!motion && !s.touched) {
      // Reduced motion: hold still on India until someone drags it.
      s.yaw = target;
      s.pitch = 0;
      s.vYaw = 0;
      s.vPitch = 0;
    } else if (!s.dragging) {
      // Coast after a flick, then spring back toward the resting view.
      const settle = intro < 1 ? 60 : 9 * clamp((s.clock - s.released - 0.5) / 1.2, 0, 1);
      const damp = intro < 1 ? 2 * Math.sqrt(60) : Math.max(1.6, 2 * Math.sqrt(settle) * 0.9);
      s.vYaw += (settle * (target - s.yaw) - damp * s.vYaw) * dt;
      s.vPitch += (settle * (0 - s.pitch) - damp * s.vPitch) * dt;
      s.yaw = clamp(s.yaw + s.vYaw * dt, -YAW_LIMIT - 0.5, YAW_LIMIT + 0.5);
      s.pitch = clamp(s.pitch + s.vPitch * dt, PITCH_MIN - 0.2, PITCH_MAX + 0.2);
    }

    const g = globe.current;
    if (g) {
      g.rotation.set(REST_TILT + s.pitch, REST_YAW + s.yaw, 0, "XYZ");
    }

    if (motion) u.arcs.uTime.value += dt;
    u.arcs.uMotion.value = motion ? 1 : 0;
    u.arcs.uReveal.value = motion ? clamp((s.clock - INTRO * 0.55) / 1.4, 0, 1) : 1;
    if (!motion) u.arcs.uBaseA.value = Math.max(u.arcs.uBaseA.value, 0.45);

    // Fit the globe to the slot, whatever its shape, and size the dots in device pixels.
    const cam = camera.current;
    if (cam && slot) {
      const aspect = slot.clientWidth / Math.max(1, slot.clientHeight);
      const dist = FIT / Math.min(1, aspect);
      if (cam.position.z !== dist) cam.position.set(0, 0, dist);
      u.halo.uCenter.value.set(0, 0, -dist);
      u.dots.uHalfH.value = slot.clientHeight * gl.getPixelRatio() * 0.5;
    }
    u.dots.uDot.value = low ? 0.025 : 0.0155;
  });

  return (
    <>
      <PerspectiveCamera makeDefault ref={camera} fov={30} near={0.1} far={30} position={[0, 0, FIT]} />
      {/* Atmosphere, drawn first and behind everything */}
      <mesh renderOrder={0} scale={1 + 0.3}>
        <sphereGeometry args={[1, 48, 32]} />
        <shaderMaterial
          vertexShader={S.HALO_VERT}
          fragmentShader={S.HALO_FRAG}
          uniforms={u.halo}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
        />
      </mesh>
      <group ref={globe}>
        {/* The body writes depth so the far side's dots and arcs stay hidden */}
        <mesh renderOrder={1}>
          <sphereGeometry args={[0.996, low ? 48 : 64, low ? 32 : 48]} />
          <shaderMaterial
            vertexShader={S.BODY_VERT}
            fragmentShader={S.BODY_FRAG}
            uniforms={u.body}
            transparent
            depthWrite
          />
        </mesh>
        <points geometry={dots} renderOrder={2}>
          <shaderMaterial
            vertexShader={S.DOTS_VERT}
            fragmentShader={S.DOTS_FRAG}
            uniforms={u.dots}
            transparent
            depthWrite={false}
          />
        </points>
        <mesh geometry={arcs} renderOrder={3} frustumCulled={false}>
          <shaderMaterial
            vertexShader={S.ARC_VERT}
            fragmentShader={S.ARC_FRAG}
            uniforms={u.arcs}
            transparent
            depthWrite={false}
          />
        </mesh>
        <instancedMesh
          ref={markers}
          args={[marks.geo, undefined, marks.mats.length]}
          renderOrder={4}
          frustumCulled={false}
        >
          <shaderMaterial
            vertexShader={S.MARK_VERT}
            fragmentShader={S.MARK_FRAG}
            uniforms={u.marks}
            transparent
            depthWrite={false}
          />
        </instancedMesh>
      </group>
    </>
  );
}
