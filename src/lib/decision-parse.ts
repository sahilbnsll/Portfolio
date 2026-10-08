/**
 * Reads a decision title (`detail.decisions[].title` in src/data/projects.json) as the choice it
 * describes, so DecisionCards can draw it: "EC2 over managed SFTP" is EC2 chosen and managed SFTP
 * rejected. Only the words of the title are used; a title in no known form stays a plain title.
 *
 *   "X over Y", "X instead of Y", "X, not Y"  ->  over   (Y may be "A or B": two rejected options)
 *   "X vs Y", "X versus Y"                    ->  versus (no winner is implied, none is drawn)
 *   "X for A, Y for B"                        ->  split  (a different tool for each job)
 */

export type DecisionShape =
  | { kind: "over"; chosen: string; rejected: string[] }
  | { kind: "versus"; options: [string, string] }
  | { kind: "split"; pairs: { choice: string; use: string }[] }
  | { kind: "plain"; title: string };

const tidy = (s: string) => s.trim().replace(/[.;:]+$/, "").trim();

function over(chosenRaw: string, rejectedRaw: string, title: string): DecisionShape {
  const chosen = tidy(chosenRaw);
  const rejected = rejectedRaw
    .split(/\s+or\s+/i)
    .map(tidy)
    .filter(Boolean);
  if (!chosen || rejected.length === 0) return { kind: "plain", title };
  return { kind: "over", chosen, rejected };
}

export function parseDecisionTitle(raw: string): DecisionShape {
  const title = tidy(raw.replace(/\s+/g, " "));
  if (!title) return { kind: "plain", title };

  let m = /^(.+?),\s*(?:and\s+)?not\s+(.+)$/i.exec(title);
  if (m) return over(m[1], m[2], title);
  m = /^(.+?)\s+instead\s+of\s+(.+)$/i.exec(title);
  if (m) return over(m[1], m[2], title);
  m = /^(.+?)\s+over\s+(.+)$/i.exec(title);
  if (m) return over(m[1], m[2], title);
  m = /^(.+?)\s+(?:vs\.?|versus)\s+(.+)$/i.exec(title);
  if (m && tidy(m[1]) && tidy(m[2])) return { kind: "versus", options: [tidy(m[1]), tidy(m[2])] };
  m = /^(.+?)\s+for\s+(.+?),\s*(.+?)\s+for\s+(.+)$/i.exec(title);
  if (m)
    return {
      kind: "split",
      pairs: [
        { choice: tidy(m[1]), use: tidy(m[2]) },
        { choice: tidy(m[3]), use: tidy(m[4]) },
      ],
    };
  return { kind: "plain", title };
}
