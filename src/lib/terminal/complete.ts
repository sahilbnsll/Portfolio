import { ALIASES } from "./commands";
import { HOME_SECTIONS, ROUTES } from "./content";
import { PROJECT_SLUGS, SITE_POST_SLUGS } from "./data";
import { childrenOf, lookup, resolvePath } from "./fs";
import { commandNames } from "./shell";
import { SKILL_NODES } from "@/lib/skill-graph";
import type { Env } from "./types";

/** Tab completion for the line being typed. Pure: returns the new line and any choices. */

export interface Completion {
  /** The line after completing as far as is unambiguous. */
  value: string;
  /** More than one candidate: show these. */
  options: string[];
}

const PATH_COMMANDS = new Set(["ls", "tree", "cat", "cd", "open", "grep"]);

function pathCandidates(env: Env, token: string, dirsOnly: boolean): string[] {
  const slash = token.lastIndexOf("/");
  const dirPart = slash >= 0 ? token.slice(0, slash + 1) : "";
  const base = (slash >= 0 ? token.slice(slash + 1) : token).toLowerCase();
  const dir = lookup(resolvePath(env.cwd, dirPart || "."));
  if (!dir || dir.type !== "dir") return [];
  return childrenOf(dir)
    .filter((c) => c.name.toLowerCase().startsWith(base) && (!dirsOnly || c.type === "dir"))
    .map((c) => dirPart + c.name + (c.type === "dir" ? "/" : ""));
}

function argCandidates(env: Env, command: string, token: string, argIndex: number): string[] {
  const t = token.toLowerCase();
  const pick = (list: Iterable<string>) => [...list].filter((x) => x.toLowerCase().startsWith(t));
  if (command === "cd") return pathCandidates(env, token, true);
  if (command === "open") {
    return [
      ...pathCandidates(env, token, false),
      ...pick([...PROJECT_SLUGS, ...SITE_POST_SLUGS, ...Object.keys(ROUTES), ...HOME_SECTIONS]),
    ];
  }
  if (command === "grep") return argIndex >= 2 ? pathCandidates(env, token, false) : [];
  if (PATH_COMMANDS.has(command)) return pathCandidates(env, token, false);
  if (command === "project") return pick(PROJECT_SLUGS);
  if (command === "route" || command === "skills") return pick(SKILL_NODES.map((n) => n.id.toLowerCase()).filter((id) => !/\s/.test(id)));
  if (command === "theme") return pick(["light", "dark", "toggle"]);
  if (command === "help" || command === "man" || command === "which") return pick(commandNames());
  return [];
}

function commonPrefix(items: string[]): string {
  let p = items[0] ?? "";
  for (const s of items) while (!s.toLowerCase().startsWith(p.toLowerCase())) p = p.slice(0, -1);
  return p;
}

export function complete(input: string, env: Env): Completion {
  // Only the command being typed: after the last separator.
  const sep = Math.max(input.lastIndexOf("&&") + 1, input.lastIndexOf(";"), input.lastIndexOf("|"));
  const segStart = sep > 0 ? sep + 1 : 0;
  const segment = input.slice(segStart);
  const lead = segment.length - segment.trimStart().length;
  const text = segment.slice(lead);
  const words = text.split(/\s+/).filter(Boolean);
  const endsWithSpace = /\s$/.test(text);
  const index = endsWithSpace ? words.length : Math.max(0, words.length - 1);
  const token = endsWithSpace ? "" : (words[words.length - 1] ?? "");
  const tokenStart = input.length - token.length;

  let matches: string[];
  if (index === 0) {
    matches = [...new Set(commandNames())].filter((c) => c.startsWith(token.toLowerCase()));
  } else {
    const first = words[0].toLowerCase();
    const command = ALIASES[first] ? ALIASES[first].split(" ")[0] : first;
    matches = [...new Set(argCandidates(env, command, token, index))];
  }
  matches.sort();
  if (matches.length === 0) return { value: input, options: [] };

  const before = input.slice(0, tokenStart);
  if (matches.length === 1) {
    const only = matches[0];
    return { value: before + only + (only.endsWith("/") ? "" : " "), options: [] };
  }
  const prefix = commonPrefix(matches);
  return { value: before + (prefix.length > token.length ? prefix : token), options: matches };
}
