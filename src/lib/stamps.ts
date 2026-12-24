/** Reading stamps: which pages a visitor has finished. Kept in their own browser only. */

export const STAMP_KEY = "stamps";
export const STAMP_EVENT = "stamps:change";
export type Stamps = Record<string, number>;

export const TOOL_STAMPS: [path: string, name: string][] = [
  ["/on-call", "You're on call"],
  ["/break-it", "Break the system"],
  ["/aws-savings", "AWS savings estimator"],
  ["/terraform-plan", "Terraform plan checker"],
  ["/downtime", "Downtime calculator"],
  ["/job-match", "Job match"],
];

/** How a page earns its stamp: read to the end, used, or not at all. */
export function kindOf(path: string): "read" | "use" | null {
  if (/^\/(projects|blog)\/[^/]+$/.test(path)) return "read";
  return TOOL_STAMPS.some(([p]) => p === path) ? "use" : null;
}

/** Whatever is in storage, made safe: known kinds of path, real dates. */
export function parseStamps(raw: string | null): Stamps {
  try {
    const v: unknown = JSON.parse(raw ?? "{}");
    if (typeof v !== "object" || v === null || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v).filter(([p, t]) => kindOf(p) && typeof t === "number" && t > 0)) as Stamps;
  } catch {
    return {};
  }
}

export function readStamps(): Stamps {
  try {
    return parseStamps(localStorage.getItem(STAMP_KEY));
  } catch {
    return {};
  }
}

/** Adds one; false when it was there already or storage is off. */
export function addStamp(path: string): boolean {
  const all = readStamps();
  if (all[path] || !kindOf(path)) return false;
  try {
    localStorage.setItem(STAMP_KEY, JSON.stringify({ ...all, [path]: Date.now() }));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(STAMP_EVENT));
  return true;
}

export function clearStamps() {
  try {
    localStorage.removeItem(STAMP_KEY);
  } catch {}
  window.dispatchEvent(new Event(STAMP_EVENT));
}
