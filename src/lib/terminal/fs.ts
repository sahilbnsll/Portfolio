import { COST_OPTIMIZATION, INCIDENT_01 } from "./content";
import {
  CERTS,
  ORGS,
  POSTS,
  PROJECTS,
  SCHOOLS,
  SKILL_CATEGORIES,
  certLines,
  orgLines,
  postFileSlug,
  postLines,
  projectLines,
  projectSlug,
  skillLines,
  slugify,
} from "./data";
import { out, tip } from "./lines";
import { contactLines, profileLines } from "./profile";
import { formatDate } from "@/lib/blog";
import type { Effect, TLine } from "./types";

/**
 * A read-only virtual filesystem over the portfolio's own data, so `cd`, `ls`, `cat` and
 * `tree` work on real content (projects, articles, roles, certifications, skills).
 * Home is /Users/sahil, like macOS.
 */

export interface FsFile {
  type: "file";
  name: string;
  desc: string;
  read: () => TLine[];
  /** What `open <file>` does. */
  open?: Effect;
}
export interface FsDir {
  type: "dir";
  name: string;
  desc: string;
  children: () => FsNode[];
}
export type FsNode = FsFile | FsDir;

export const HOME = "/Users/sahil";

const file = (name: string, desc: string, read: () => TLine[], open?: Effect): FsFile => ({ type: "file", name, desc, read, open });
const dir = (name: string, desc: string, children: () => FsNode[]): FsDir => ({ type: "dir", name, desc, children });

const homeChildren = (): FsNode[] => {
  const takenPosts = new Set<string>();
  return [
    file("about.md", "Who Sahil is, in one screen", profileLines),
    file("contact.md", "Email, 15-minute call, socials", contactLines),
    file("resume.pdf", "Résumé (a PDF: use `open resume`)", () => [
      out("resume.pdf: binary file. Use `open resume` for the interactive résumé.", "warn"),
      tip("The PDF itself downloads from the home page (Download Resume)."),
    ], { type: "navigate", path: "/resume" }),
    file("cost-optimization.md", "AWS cost savings breakdown", () => COST_OPTIMIZATION.map((l) => out(l))),
    file("incident-01.log", "Production post-mortem", () => INCIDENT_01.map((l) => out(l))),
    dir("skills", `${SKILL_CATEGORIES.length} skill categories`, () =>
      SKILL_CATEGORIES.map((c) => file(`${slugify(c.name)}.md`, `${c.skills.length} skills`, () => skillLines(c.skills))),
    ),
    dir("experience", "Roles and what changed because of them", () =>
      ORGS.map((o) => file(`${slugify(o.name)}.md`, o.positions.map((p) => p.title).join("; "), () => orgLines(o))),
    ),
    dir("education", "Where I studied", () =>
      SCHOOLS.map((o) => file(`${slugify(o.name)}.md`, o.positions.map((p) => p.title).join("; "), () => orgLines(o))),
    ),
    dir("projects", `${PROJECTS.length} case studies`, () =>
      PROJECTS.map((p) =>
        file(`${projectSlug(p)}.md`, p.name, () => projectLines(p), { type: "navigate", path: `/projects/${projectSlug(p)}` }),
      ),
    ),
    dir("blog", `${POSTS.length} articles, newest first`, () =>
      POSTS.map((post) => {
        const slug = postFileSlug(post, takenPosts);
        const inSite = !post.external && !!post.href && post.href.startsWith("/blog/");
        return file(
          `${slug}.md`,
          `${formatDate(post.date)} · ${post.title}`,
          () => postLines(post),
          inSite ? { type: "navigate", path: post.href! } : undefined,
        );
      }),
    ),
    dir("certifications", `${CERTS.length} credentials`, () =>
      CERTS.map((c) => file(`${slugify(c.name)}.md`, `${c.organization}, ${c.issueDate}`, () => certLines(c))),
    ),
  ];
};

const ROOT: FsDir = dir("", "/", () => [dir("Users", "", () => [dir("sahil", "home", homeChildren)])]);

// Children are built once per directory per page visit (data never changes at runtime).
const cache = new Map<FsDir, FsNode[]>();
export function childrenOf(d: FsDir): FsNode[] {
  let c = cache.get(d);
  if (!c) cache.set(d, (c = d.children()));
  return c;
}

/** Turns `input` (relative, `~`, `..`, absolute) into an absolute path with no `.` or `..`. */
export function resolvePath(cwd: string, input: string): string {
  let base = cwd;
  let rest = input.trim();
  if (rest === "~" || rest.startsWith("~/")) {
    base = HOME;
    rest = rest.slice(1);
  } else if (rest.startsWith("/")) {
    base = "/";
  }
  const parts = base.split("/").filter(Boolean);
  for (const seg of rest.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") parts.pop();
    else parts.push(seg);
  }
  return "/" + parts.join("/");
}

/** The node at an absolute path (names match case-insensitively, like macOS), or null. */
export function lookup(abs: string): FsNode | null {
  let node: FsNode = ROOT;
  for (const seg of abs.split("/").filter(Boolean)) {
    if (node.type !== "dir") return null;
    const next: FsNode | undefined = childrenOf(node).find((c) => c.name.toLowerCase() === seg.toLowerCase());
    if (!next) return null;
    node = next;
  }
  return node;
}

/** Canonical absolute path for a node found case-insensitively. */
export function canonical(abs: string): string {
  const parts: string[] = [];
  let node: FsNode = ROOT;
  for (const seg of abs.split("/").filter(Boolean)) {
    if (node.type !== "dir") break;
    const next: FsNode | undefined = childrenOf(node).find((c) => c.name.toLowerCase() === seg.toLowerCase());
    if (!next) break;
    parts.push(next.name);
    node = next;
  }
  return "/" + parts.join("/");
}

/** `~`, `~/projects`, or the absolute path outside home. */
export function displayPath(abs: string): string {
  if (abs === HOME) return "~";
  if (abs.startsWith(HOME + "/")) return "~" + abs.slice(HOME.length);
  return abs;
}

/** zsh's default prompt shows only the last path component: `sahil@portfolio projects %`. */
export function promptDir(abs: string): string {
  if (abs === HOME) return "~";
  if (abs === "/") return "/";
  return abs.split("/").filter(Boolean).pop() ?? "/";
}

/** Every file under a node, with its absolute path (for `grep -r`). */
export function walk(abs: string, node: FsNode): { path: string; file: FsFile }[] {
  if (node.type === "file") return [{ path: abs, file: node }];
  return childrenOf(node).flatMap((c) => walk(`${abs === "/" ? "" : abs}/${c.name}`, c));
}
