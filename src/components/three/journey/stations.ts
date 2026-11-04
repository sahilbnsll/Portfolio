/**
 * The stops on the site's journey. Each one nudges the backdrop's camera, the density of the
 * network, and the hue of its accent light. All of it is small on purpose: the world should feel
 * like it changes as you travel, never compete with the text.
 */
export type Station = {
  /** Camera offset (world units) and roll (radians). */
  x: number;
  y: number;
  z: number;
  roll: number;
  /** Multiplies the network's opacity. */
  density: number;
  /** Accent light, shifted from the theme colour in HSL (hue as a fraction of a turn). */
  dh: number;
  ds: number;
  dl: number;
};

const S = (x: number, y: number, z: number, roll: number, density: number, dh: number, ds = 0, dl = 0): Station => ({
  x, y, z, roll, density, dh, ds, dl,
});

export const HOME_SECTIONS = [
  "stack",
  "about",
  "experience",
  "projects",
  "architecture",
  "skills",
  "graph",
  "testimonials",
  "certifications",
  "github",
  "posts",
  "philosophy",
] as const;

/** Before the first section (the hero). */
export const HERO_STATION = S(0, 0, 0, 0, 1, 0);

const HOME_STATIONS: Station[] = [
  S(-0.5, 0.1, -0.3, 0.012, 1.0, 0.02), // stack
  S(0.6, -0.1, 0.2, -0.014, 0.9, -0.02), // about
  S(-0.7, 0.2, -0.6, 0.016, 1.05, 0.05), // experience
  S(0.4, 0.0, -1.0, -0.01, 1.2, 0.08, 0.05), // projects
  S(0.0, 0.3, 0.6, 0.0, 1.15, 0.13, 0.08), // architecture
  S(-0.6, -0.2, -0.4, 0.018, 1.1, 0.17, 0.06), // skills
  S(0.7, 0.1, -0.8, -0.016, 1.25, 0.2, 0.08), // graph
  S(-0.3, -0.1, 0.4, 0.01, 0.9, -0.04), // testimonials
  S(0.5, 0.2, 0.0, -0.012, 0.95, 0.03), // certifications
  S(-0.5, 0.0, -0.5, 0.014, 1.1, 0.1, 0.04), // github
  S(0.3, -0.2, 0.3, -0.008, 0.9, -0.03), // posts
  S(0.0, 0.1, 0.8, 0.0, 0.85, 0.0, -0.05), // philosophy
];

const ROUTE_STATIONS: Record<string, Station> = {
  projects: S(0.4, 0.0, -0.8, -0.01, 1.15, 0.08, 0.05),
  blog: S(-0.5, 0.1, 0.3, 0.012, 0.95, -0.03),
  contact: S(0.0, 0.2, -0.4, 0.0, 1.1, 0.14, 0.06),
  resume: S(0.5, -0.1, 0.0, -0.012, 0.9, 0.02),
};

type Cache = { path: string; els: (HTMLElement | null)[] };
let cache: Cache = { path: "", els: [] };

/**
 * The station for where the visitor is now. On the home page it follows the section under the
 * middle of the screen; elsewhere each route has its own fixed station.
 */
export function currentStation(path: string): Station {
  if (path !== "/") {
    const first = path.split("/")[1] ?? "";
    return ROUTE_STATIONS[first] ?? HERO_STATION;
  }
  if (cache.path !== path || cache.els.some((e) => !e || !e.isConnected)) {
    cache = { path, els: HOME_SECTIONS.map((id) => document.getElementById(id)) };
  }
  const line = innerHeight * 0.45;
  let idx = -1;
  for (let i = 0; i < cache.els.length; i++) {
    const el = cache.els[i];
    if (el && el.getBoundingClientRect().top <= line) idx = i;
  }
  return idx < 0 ? HERO_STATION : HOME_STATIONS[idx];
}
