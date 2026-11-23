"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

/**
 * What the device can take, decided once in the browser:
 *  - "off": no WebGL, Save-Data on, or a test context failed. Pages show their still fallbacks.
 *  - "low": phones, tablets, and machines with few cores or little memory: lighter scenes, 1x pixels.
 *  - "high": everything else.
 */
export type GLTier = "off" | "low" | "high";

export function detectGLTier(): GLTier {
  if (typeof window === "undefined") return "off";
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return "off";
  // A switch for tests and for anyone who wants the plain page: localStorage gl = "off".
  try {
    if (localStorage.getItem("gl") === "off") return "off";
  } catch {
    /* storage blocked: carry on */
  }
  try {
    const probe = document.createElement("canvas");
    const gl = (probe.getContext("webgl2") || probe.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return "off";
    gl.getExtension("WEBGL_lose_context")?.loseContext(); // hand the test context straight back
  } catch {
    return "off";
  }
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory || 4;
  return coarse || cores <= 4 || memory <= 4 ? "low" : "high";
}

/**
 * Shared state between the page and the two WebGL layers (GLRoot): whether the scene layer is up,
 * the device tier, how many section scenes are on screen (the layer sleeps when there are none), and
 * how many are near the screen and want the layer at all (on phones it loads only for them).
 */
type State = { ready: boolean; tier: GLTier; active: number; wanted: number };
let state: State = { ready: false, tier: "off", active: 0, wanted: 0 };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const glStore = {
  get: () => state,
  set(patch: Partial<State>) {
    state = { ...state, ...patch };
    emit();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** A section scene came near the screen and needs the scene layer (returns the release). */
  want() {
    glStore.set({ wanted: state.wanted + 1 });
    let done = false;
    return () => {
      if (done) return;
      done = true;
      glStore.set({ wanted: Math.max(0, state.wanted - 1) });
    };
  },
  /** A section scene came on screen (returns the matching release). */
  claim() {
    glStore.set({ active: state.active + 1 });
    let done = false;
    return () => {
      if (done) return;
      done = true;
      glStore.set({ active: Math.max(0, state.active - 1) });
    };
  },
};

const SERVER: State = { ready: false, tier: "off", active: 0, wanted: 0 };
export const useGL = () => useSyncExternalStore(glStore.subscribe, glStore.get, () => SERVER);

/** Reads a theme colour token (an HSL triple like "136.6 41.4% 30.8%") as a CSS colour string. */
export function themeColor(token: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  if (!v) return fallback;
  const [h, s, l] = v.split(/\s+/);
  return `hsl(${h}, ${s}, ${l})`;
}

export const isDarkTheme = () => typeof document !== "undefined" && document.documentElement.classList.contains("dark");

/**
 * For a section that shows its 3D version only once the scene layer is up (useGL().ready): attach
 * the returned ref to it and, while it is near the screen, it asks for the layer the way a
 * <Scene3D> does. On phones the layer is loaded only for pages that need it (Providers, GLGate).
 */
export function useWantGLNear<T extends Element>(margin = "600px") {
  const [el, setEl] = useState<T | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [el, margin]);
  useEffect(() => (near ? glStore.want() : undefined), [near]);
  return useCallback((node: T | null) => setEl(node), []);
}

