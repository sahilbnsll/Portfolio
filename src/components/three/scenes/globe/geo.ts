import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { isLand } from "./land";

const D2R = Math.PI / 180;

/** Latitude/longitude in degrees to a point on a sphere, longitude 0 facing +z (the camera). */
export function toVec(lat: number, lon: number, r = 1) {
  const la = lat * D2R;
  const lo = lon * D2R;
  return new THREE.Vector3(r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo));
}

/** Home: Gurugram, India (PROFILE.location in src/lib/ai-knowledge.ts). */
export const HOME = { lat: 28.46, lon: 77.03 };

/**
 * Where the arcs go. The repo's data names employers (src/data/career.json) but never says where
 * they are, and ai-knowledge.ts says he is "open to remote, hybrid or on-site work, in any country".
 * So these are generic "remote" endpoints spread over the half of the globe seen from India, not
 * offices or cities.
 */
export const REMOTE: { lat: number; lon: number; label: string }[] = [
  { lat: 50, lon: 9, label: "remote" },
  { lat: 25, lon: 52, label: "remote" },
  { lat: 2, lon: 106, label: "remote" },
  { lat: 36, lon: 134, label: "remote" },
  { lat: -28, lon: 143, label: "remote" },
];

/**
 * Dots in latitude rows, evenly spaced along each row, with every other row shifted half a step.
 * `land` is 1 for land dots and 0 for ocean dots.
 */
export function buildDots(rows: number) {
  const pos: number[] = [];
  const land: number[] = [];
  for (let i = 0; i < rows; i++) {
    const lat = -90 + ((i + 0.5) * 180) / rows;
    const n = Math.max(1, Math.round(Math.cos(lat * D2R) * rows * 2));
    const shift = (i % 2) * 0.5;
    for (let j = 0; j < n; j++) {
      const lon = -180 + ((j + shift) * 360) / n;
      const v = toVec(lat, lon);
      pos.push(v.x, v.y, v.z);
      land.push(isLand(lon, lat) ? 1 : 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aLand", new THREE.Float32BufferAttribute(land, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  return g;
}

/** Great-circle path from a to b, lifted off the surface in proportion to its length. */
function arcPoints(a: THREE.Vector3, b: THREE.Vector3, steps = 48) {
  const w = a.angleTo(b);
  const lift = Math.min(0.2, 0.04 + w * 0.13);
  const s = Math.sin(w);
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const v = a
      .clone()
      .multiplyScalar(Math.sin((1 - t) * w) / s)
      .add(b.clone().multiplyScalar(Math.sin(t * w) / s));
    pts.push(v.multiplyScalar(1.003 + lift * Math.sin(Math.PI * t)));
  }
  return pts;
}

/** Every arc as one thin tube, merged into a single geometry. uv.x runs 0 → 1 from home outwards. */
export function buildArcs(seeds: number[], radius: number) {
  const home = toVec(HOME.lat, HOME.lon);
  const parts = REMOTE.map((p, i) => {
    const curve = new THREE.CatmullRomCurve3(arcPoints(home, toVec(p.lat, p.lon)));
    const tube = new THREE.TubeGeometry(curve, 72, radius, 5, false);
    const n = tube.getAttribute("position").count;
    tube.setAttribute("aSeed", new THREE.Float32BufferAttribute(new Array(n).fill(seeds[i]), 1));
    tube.deleteAttribute("normal");
    return tube;
  });
  const merged = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/** One flat square per marker, lying on the globe: home first, then each remote endpoint. */
export function buildMarkers(seeds: number[]) {
  const geo = new THREE.PlaneGeometry(1, 1);
  const spots = [{ ...HOME, kind: 1, size: 0.34, seed: 0 }].concat(
    REMOTE.map((p, i) => ({ lat: p.lat, lon: p.lon, kind: 0, size: 0.16, seed: seeds[i] })),
  );
  const mats: THREE.Matrix4[] = [];
  const kind = new Float32Array(spots.length);
  const seed = new Float32Array(spots.length);
  const z = new THREE.Vector3(0, 0, 1);
  spots.forEach((s, i) => {
    const n = toVec(s.lat, s.lon);
    const q = new THREE.Quaternion().setFromUnitVectors(z, n);
    mats.push(new THREE.Matrix4().compose(n.clone().multiplyScalar(1.004), q, new THREE.Vector3(s.size, s.size, 1)));
    kind[i] = s.kind;
    seed[i] = s.seed;
  });
  geo.setAttribute("aKind", new THREE.InstancedBufferAttribute(kind, 1));
  geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 1));
  return { geo, mats };
}
