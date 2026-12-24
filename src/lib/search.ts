/** Site search (Ctrl+K): matching and ranking. Pure; the index comes from /search.json. */

export type Kind = "Page" | "Tool" | "Case study" | "Essay" | "Incident" | "Skill";
export type Item = {
  kind: Kind;
  title: string;
  /** one line under the title */
  about: string;
  href: string;
  /** more words to match, not shown */
  words?: string;
  /** opens on another site */
  away?: boolean;
};

/** Lowercase, without accents, so "resume" finds "Résumé". */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const ORDER: Kind[] = ["Tool", "Page", "Case study", "Essay", "Incident", "Skill"];

/** What people type for things the site calls something else. */
const ALSO: Record<string, string[]> = {
  k8s: ["kubernetes"],
  kube: ["kubernetes"],
  tf: ["terraform"],
  cv: ["resume"],
  hire: ["contact", "resume"],
  email: ["contact"],
  phone: ["contact"],
  cost: ["savings", "cost"],
  bill: ["savings", "bill"],
  uptime: ["downtime", "uptime", "status"],
  sla: ["downtime", "sla"],
  slo: ["downtime", "slo"],
  game: ["on call"],
  postmortem: ["incident", "postmortem"],
  pg: ["postgresql", "postgres"],
  gha: ["github actions"],
  article: ["essay", "writing"],
  blog: ["blog", "writing"],
};

/** One word against one text: whole word, then start of a word, then anywhere. */
function hit(text: string, word: string): number {
  if (!text.includes(word)) return 0;
  const w = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`(^|[^a-z0-9])${w}(?![a-z0-9])`).test(text)) return 3;
  if (new RegExp(`(^|[^a-z0-9])${w}`).test(text)) return 2;
  return word.length > 2 ? 1 : 0;
}

export function search(items: readonly Item[], query: string, limit = 24): Item[] {
  const words = fold(query)
    .split(/[\s,/]+/)
    .filter(Boolean)
    .slice(0, 8);
  if (!words.length) return [];
  const whole = words.join(" ");
  const scored: { item: Item; score: number }[] = [];
  for (const item of items) {
    const title = fold(item.title);
    const about = fold(item.about);
    const more = fold(`${item.kind} ${item.words ?? ""}`);
    let score = 0;
    let all = true;
    for (const w of words) {
      const best = Math.max(...[w, ...(ALSO[w] ?? [])].map((v) => Math.max(hit(title, v) * 10, hit(more, v) * 4, hit(about, v) * 3)));
      if (!best) {
        all = false;
        break;
      }
      score += best;
    }
    if (!all) continue;
    if (title === whole) score += 40;
    else if (title.startsWith(whole)) score += 15;
    score += (ORDER.length - ORDER.indexOf(item.kind)) * 0.5;
    scored.push({ item, score });
  }
  // equal scores keep the order of the index
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.item);
}

/** Results grouped by kind; the group holding the best match comes first. */
export function grouped(items: readonly Item[]): { kind: Kind; items: Item[] }[] {
  const groups = new Map<Kind, Item[]>();
  for (const i of items) groups.set(i.kind, [...(groups.get(i.kind) ?? []), i]);
  return [...groups].map(([kind, list]) => ({ kind, items: list }));
}
