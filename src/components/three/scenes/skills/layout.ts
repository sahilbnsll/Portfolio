import { SKILL_LINKS, SKILL_NODES, START_ID, distFromStart, type Cat } from "@/lib/skill-graph";

/** Distance from the centre for each kind of skill: DevOps in the middle, outcomes close in, then the rest. */
export const SHELL: Record<Cat, number> = {
  hub: 0,
  outcome: 2.6,
  platform: 3.65,
  tool: 4.65,
  language: 5.2,
};

/** Billboard radius (world units) for each kind of skill. */
export const NODE_SIZE: Record<Cat, number> = {
  hub: 0.66,
  outcome: 0.43,
  platform: 0.37,
  tool: 0.31,
  language: 0.33,
};

/** The map is flatter than it is wide, to suit a wide slot. */
export const Y_SQUASH = 0.55;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface OrbitLayout {
  /** xyz per node, in SKILL_NODES order. */
  pos: Float32Array;
  /** Links as node index pairs, the inner end first so packets flow outward from DevOps. */
  links: { a: number; b: number; strength: number }[];
}

/**
 * A spherical force layout: every skill sits on its shell, and on that shell it is pulled toward
 * the skills it connects to and pushed away from the rest. Seeded, so every visit draws the same map.
 */
export function buildOrbitLayout(): OrbitLayout {
  const r = rng(41);
  const n = SKILL_NODES.length;
  const index = new Map(SKILL_NODES.map((s, i) => [s.id, i]));
  const radius = SKILL_NODES.map((s) => SHELL[s.cat] * (s.cat === "hub" ? 1 : 0.94 + r() * 0.12));
  // Outcomes sit evenly on a level ring around DevOps, so from above they never hide it.
  const outcomes = SKILL_NODES.filter((s) => s.cat === "outcome").map((s) => s.id);
  const fixed = SKILL_NODES.map((s) => s.cat === "hub" || s.cat === "outcome");
  const p = SKILL_NODES.map((node, i) => {
    if (node.cat === "outcome") {
      const a = (outcomes.indexOf(node.id) / outcomes.length) * Math.PI * 2 + 0.3;
      return [Math.cos(a) * SHELL.outcome, 0, Math.sin(a) * SHELL.outcome];
    }
    // random direction on the sphere
    const u = r() * 2 - 1;
    const th = r() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    return [s * Math.cos(th) * radius[i], u * radius[i], s * Math.sin(th) * radius[i]];
  });

  const links = SKILL_LINKS.map((l) => {
    let a = index.get(l.source) ?? 0;
    let b = index.get(l.target) ?? 0;
    if (distFromStart(SKILL_NODES[a].id) > distFromStart(SKILL_NODES[b].id)) [a, b] = [b, a];
    if (SKILL_NODES[b].id === START_ID) [a, b] = [b, a];
    return { a, b, strength: l.strength };
  });

  const f = p.map(() => [0, 0, 0]);
  for (let step = 0; step < 360; step++) {
    const heat = 1 - step / 360;
    for (const v of f) v.fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = p[i][0] - p[j][0];
        const dy = p[i][1] - p[j][1];
        const dz = p[i][2] - p[j][2];
        const d2 = Math.max(0.04, dx * dx + dy * dy + dz * dz);
        const k = 0.9 / d2;
        f[i][0] += dx * k;
        f[i][1] += dy * k;
        f[i][2] += dz * k;
        f[j][0] -= dx * k;
        f[j][1] -= dy * k;
        f[j][2] -= dz * k;
      }
    }
    for (const { a, b, strength } of links) {
      const dx = p[b][0] - p[a][0];
      const dy = p[b][1] - p[a][1];
      const dz = p[b][2] - p[a][2];
      const k = 0.12 * (0.4 + strength);
      f[a][0] += dx * k;
      f[a][1] += dy * k;
      f[a][2] += dz * k;
      f[b][0] -= dx * k;
      f[b][1] -= dy * k;
      f[b][2] -= dz * k;
    }
    for (let i = 0; i < n; i++) {
      if (fixed[i]) continue;
      const step = 0.08 * heat + 0.01;
      const x = p[i][0] + f[i][0] * step;
      const y = p[i][1] + f[i][1] * step;
      const z = p[i][2] + f[i][2] * step;
      const len = Math.hypot(x, y, z) || 1;
      p[i] = [(x / len) * radius[i], (y / len) * radius[i], (z / len) * radius[i]];
    }
  }

  const pos = new Float32Array(n * 3);
  p.forEach((v, i) => pos.set([v[0], v[1] * Y_SQUASH, v[2]], i * 3));
  return { pos, links };
}
