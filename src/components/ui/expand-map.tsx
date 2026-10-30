"use client";

import React, { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { MapCloudscape } from "@/components/ui/cloudscape";
// Map styles live with the map. This module is only reached through HeroMap's dynamic
// import, so no other route (and no first paint) pays for the 70 KB stylesheet.
import "maplibre-gl/dist/maplibre-gl.css";

export interface LocationMapProps {
  className?: string;
  /** Called once the map has rendered its first complete frame (MapLibre `load`). */
  onReady?: () => void;
}

// Sector 24, DLF Phase 3, Gurugram [lng, lat]
const SECTOR24_COORDS: [number, number] = [77.0516, 28.4725];

const STYLE_DARK  = "https://tiles.openfreemap.org/styles/dark";
const STYLE_LIGHT = "https://tiles.openfreemap.org/styles/positron";

/*
 * Both map styles are fetched once and kept as objects. A theme switch then hands MapLibre a
 * ready style synchronously, so the swap happens while the theme curtain holds the old picture
 * (src/lib/theme.ts) instead of landing as a network round trip and a long task mid-sweep.
 */
const loadedStyles = new Map<string, object>();
function prefetchStyle(url: string) {
  if (loadedStyles.has(url)) return;
  fetch(url)
    .then((r) => (r.ok ? r.json() : null))
    .then((style) => { if (style) loadedStyles.set(url, style); })
    .catch(() => { /* the URL still works as a fallback */ });
}

/**
 * The live map layer: MapLibre canvas + WebGL clouds, filling its positioned parent.
 * Framing (size, border, clock, fade, static placeholder) lives in src/components/HeroMap.tsx.
 */
export function LocationMap({ className = "", onReady }: LocationMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef          = useRef<any>(null);
  const initializedRef  = useRef(false);
  const onReadyRef      = useRef(onReady);
  onReadyRef.current    = onReady;
  const { resolvedTheme } = useTheme();

  /* ── Map init — runs ONCE on mount, fly-in included ─────── */
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const styleUrl = resolvedTheme === "dark" ? STYLE_DARK : STYLE_LIGHT;
    // The import is async: if this effect is cleaned up first (unmount, or React's dev
    // double-mount), the late resolution must not create a second, orphaned map.
    let cancelled = false;

    import("maplibre-gl").then((mod) => {
      if (cancelled || !mapContainerRef.current) return;
      const mgl = (mod as any).default || mod;

      const map = new mgl.Map({
        container: mapContainerRef.current,
        style: styleUrl,
        center: SECTOR24_COORDS,
        zoom: 7.5,
        pitch: 0,
        bearing: 0,
        attributionControl: false,
        scrollZoom: true,
        dragPan: true,
        dragRotate: false,
        touchZoomRotate: true,
        doubleClickZoom: true,
      });

      mapRef.current = map;

      /* Sector 24 marker */
      const el = document.createElement("div");
      el.style.cssText = "position:relative;display:flex;align-items:center;justify-content:center;cursor:pointer;";
      el.innerHTML = `
        <span class="map-ping-ring"></span>
        <span style="position:relative;width:11px;height:11px;border-radius:50%;background:#0ea5e9;border:2.5px solid white;box-shadow:0 2px 10px rgba(14,165,233,0.6);"></span>
      `;

      new mgl.Marker({ element: el }).setLngLat(SECTOR24_COORDS).addTo(map);

      /* Fly-in on first load only */
      map.on("load", () => {
        onReadyRef.current?.();
        // Fetch both themes' styles in the background, ready for the first switch.
        prefetchStyle(STYLE_DARK);
        prefetchStyle(STYLE_LIGHT);
        setTimeout(() => {
          if (!mapRef.current) return;
          mapRef.current.flyTo({
            center: SECTOR24_COORDS,
            zoom: 11.5,
            speed: 0.78,
            curve: 1.3,
            essential: true,
          });
        }, 350);
      });
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      initializedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally empty — init ONCE

  /* ── Theme change: swap style, NO fly-in ────────────────── */
  useEffect(() => {
    if (!mapRef.current) return;
    const url = resolvedTheme === "dark" ? STYLE_DARK : STYLE_LIGHT;
    try { mapRef.current.setStyle(loadedStyles.get(url) ?? url); } catch { /* map not ready */ }
  }, [resolvedTheme]);

  /* ── Cloud colours per theme ─────────────────────────────── */
  // Dark mode: clouds must be BRIGHTER than the dark map background
  //   → medium-light blue-gray base + near-white peaks = luminous moonlit clouds
  // Light mode: pure white at high opacity blocks the map completely
  //   → muted blue-gray tint + very light peak + lower opacity = natural daytime
  const cloudBase    = resolvedTheme === "dark" ? "#8ab2cc" : "#a0bdd4";
  const cloudPeak    = resolvedTheme === "dark" ? "#d8eef8" : "#e8f4fc";
  const cloudOpacity = resolvedTheme === "dark" ? 0.54      : 0.38;

  return (
    <div className={`absolute inset-0 ${className}`}>
      {/* Marker ping keyframe only */}
      <style>{`
        .map-ping-ring {
          position: absolute;
          width: 26px;
          height: 26px;
          border-radius: 50%;
          background: rgba(14,165,233,0.28);
          animation: map-ping-anim 1.6s cubic-bezier(0,0,0.2,1) infinite;
        }
        @keyframes map-ping-anim {
          0%  { transform: scale(0.8); opacity: 1; }
          75% { transform: scale(2.2); opacity: 0; }
          100%{ transform: scale(2.2); opacity: 0; }
        }
      `}</style>

      {/* MapLibre canvas */}
      <div
        ref={mapContainerRef}
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* WebGL cloud overlay — geo-anchored, reads mapRef every frame */}
      <MapCloudscape
        mapInstance={mapRef}
        cloudBase={cloudBase}
        cloudPeak={cloudPeak}
        opacity={cloudOpacity}
        speed={0.32}
        className="z-[2]"
      />
    </div>
  );
}

export default LocationMap;
