import pkg from "../../../package.json";
import { infoFor, labelOf, neighborsOf, nodeById, routeTo, START_ID } from "@/lib/skill-graph";
import { formatDate, topicOf, searchText } from "@/lib/blog";
import { HOME_SECTIONS, ROUTES } from "./content";
import {
  PROJECT_SLUGS,
  POSTS,
  SITE_POST_SLUGS,
  SKILL_CATEGORIES,
  findProject,
  findSkillNode,
  postLink,
  projectLines,
  skillLines,
} from "./data";
import { HOME, canonical, childrenOf, displayPath, lookup, resolvePath, walk, type FsNode } from "./fs";
import { blank, fail, heading, ok, out, plain, row, section, tip, withEffect } from "./lines";
import { contactLines, profileLines, statsLines } from "./profile";
import { runTool, TOOL_NAMES } from "./tools";
import type { Command, Ctx, Env, Result, TLine } from "./types";

/**
 * The shell's commands. `help` is generated from this list, so what the help says and what
 * runs cannot drift apart (a unit test also checks every listed command is runnable).
 */

/** zsh-style aliases, expanded once on the first word. */
export const ALIASES: Record<string, string> = {
  ll: "ls",
  la: "ls",
  "..": "cd ..",
  "...": "cd ../..",
  "~": "cd ~",
  cls: "clear",
  c: "clear",
  h: "history",
  q: "exit",
  quit: "exit",
  logout: "exit",
  hire: "contact",
  cv: "resume",
};

/** Section names older versions of the terminal accepted for directories. */
const COMPAT_NAMES: Record<string, string> = { expertise: "skills" };

const usage = (text: string): Result => fail([out(`usage: ${text}`, "error")]);
const notFound = (cmd: string, arg: string): Result => fail(`${cmd}: ${arg}: No such file or directory`);

/** Absolute path for a typed argument. A path that does not exist is returned as typed, so
 * callers can report it (canonical() would trim it back to its nearest real parent). */
const argPath = (env: Env, arg: string): string => {
  const alias = COMPAT_NAMES[arg.toLowerCase()];
  const abs = resolvePath(env.cwd, alias ?? arg);
  return lookup(abs) ? canonical(abs) : abs;
};

// ── ls · cd · pwd · cat · tree ──────────────────────────────────────────────

function listDir(node: Extract<FsNode, { type: "dir" }>): TLine[] {
  return childrenOf(node).map((c) => row(c.type === "dir" ? `${c.name}/` : c.name, c.desc, c.type === "dir" ? "dir" : "file"));
}

const ls: Command = {
  name: "ls",
  group: "Navigate",
  usage: "ls [path]",
  summary: "List a directory with a one-line description of each entry",
  run({ env, args }) {
    const targets = args.filter((a) => !a.startsWith("-"));
    if (targets.length === 0) targets.push(".");
    const lines: TLine[] = [];
    let good = true;
    targets.forEach((t, i) => {
      const abs = argPath(env, t);
      const node = lookup(abs);
      if (!node) {
        good = false;
        lines.push(out(`ls: ${t}: No such file or directory`, "error"));
        return;
      }
      if (targets.length > 1) lines.push(...(i ? [blank()] : []), out(`${t}:`, "muted"));
      lines.push(...(node.type === "dir" ? listDir(node) : [row(node.name, node.desc, "file")]));
    });
    const atHome = targets.length === 1 && argPath(env, targets[0]) === HOME;
    return {
      lines: atHome ? [...lines, tip("Try `cd projects && ls`, `cat about.md`, `tree`, or `open <section>` (stack, about, experience, github…).")] : lines,
      ok: good,
    };
  },
};

const cd: Command = {
  name: "cd",
  group: "Navigate",
  usage: "cd [path]",
  summary: "Change directory (`cd` alone goes home; `..` goes up)",
  run({ env, args }) {
    const target = args[0] ?? "~";
    if (target === "-") return fail("cd: no previous directory in this session");
    const abs = argPath(env, target);
    const node = lookup(abs);
    if (!node) return fail(`cd: no such file or directory: ${target}`);
    if (node.type !== "dir") return fail(`cd: not a directory: ${target}`);
    return ok([], { cwd: abs });
  },
};

const pwd: Command = {
  name: "pwd",
  group: "Navigate",
  usage: "pwd",
  summary: "Print the working directory",
  run: ({ env }) => ok([out(env.cwd)]),
};

const cat: Command = {
  name: "cat",
  group: "Navigate",
  usage: "cat <file>",
  summary: "Read a file (`cat skills` reads a whole section)",
  run({ env, args }) {
    const files = args.filter((a) => !a.startsWith("-"));
    if (files.length === 0) {
      return fail([
        out("usage: cat <file> [file...]", "error"),
        out("Try: cat about.md · cat skills · cat experience · cat cost-optimization.md · cat incident-01.log"),
        tip("`ls` shows what is in the current directory."),
      ]);
    }
    const lines: TLine[] = [];
    let good = true;
    files.forEach((f, i) => {
      const node = lookup(argPath(env, f));
      if (!node) {
        good = false;
        lines.push(out(`cat: ${f}: No such file or directory`, "error"));
      } else if (node.type === "file") {
        lines.push(...(i ? [blank()] : []), ...node.read());
      } else if (["skills", "experience", "education", "certifications"].includes(node.name)) {
        // Sections whose content is the point: read every file in them.
        childrenOf(node).forEach((c) => c.type === "file" && lines.push(blank(), heading(c.name), ...c.read()));
      } else {
        lines.push(...listDir(node), tip(`\`${f}\` is a directory. Read one file: cat ${f.replace(/\/$/, "")}/<file>.`));
      }
    });
    return { lines, ok: good };
  },
};

const tree: Command = {
  name: "tree",
  group: "Navigate",
  usage: "tree [-L depth] [path]",
  summary: "Draw the directory tree (two levels by default)",
  run({ env, args }) {
    let depth = 2;
    const rest: string[] = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === "-L" && args[i + 1]) depth = Math.max(1, Math.min(4, Number(args[++i]) || 2));
      else if (!args[i].startsWith("-")) rest.push(args[i]);
    }
    const abs = argPath(env, rest[0] ?? ".");
    const node = lookup(abs);
    if (!node) return notFound("tree", rest[0] ?? ".");
    const lines: TLine[] = [out(displayPath(abs), "info")];
    let dirs = 0;
    let files = 0;
    const draw = (n: FsNode, prefix: string, level: number) => {
      if (n.type !== "dir" || level > depth) return;
      const kids = childrenOf(n);
      kids.forEach((k, i) => {
        const last = i === kids.length - 1;
        if (k.type === "dir") dirs++;
        else files++;
        lines.push(out(`${prefix}${last ? "└── " : "├── "}${k.name}${k.type === "dir" ? "/" : ""}`, k.type === "dir" ? "info" : undefined));
        draw(k, prefix + (last ? "    " : "│   "), level + 1);
      });
    };
    draw(node, "", 1);
    return ok([...lines, blank(), out(`${dirs} directories, ${files} files`, "muted")]);
  },
};

// ── open · clear · exit · theme ─────────────────────────────────────────────

function open(env: Env, rawName: string): Result {
  const key = rawName.replace(/^#/, "").trim().toLowerCase();
  if (PROJECT_SLUGS.has(key)) return withEffect([out(`Opening case study: /projects/${key}`)], { type: "navigate", path: `/projects/${key}` });
  if (SITE_POST_SLUGS.has(key)) return withEffect([out(`Opening article: /blog/${key}`)], { type: "navigate", path: `/blog/${key}` });
  if (ROUTES[key]) return withEffect([out(`Opening ${ROUTES[key]}`)], { type: "navigate", path: ROUTES[key] });
  if (key === "terminal") return ok([out("You are already in the terminal.")]);
  if ((HOME_SECTIONS as readonly string[]).includes(key)) return withEffect([out(`Scrolling to #${key}`)], { type: "scroll", id: key });

  const node = lookup(canonical(resolvePath(env.cwd, rawName)));
  if (node?.type === "file" && node.open) {
    const e = node.open;
    return withEffect([out(`Opening ${e.type === "navigate" ? e.path : node.name}`)], e);
  }
  if (node?.type === "file") return fail([out(`open: ${node.name} has no page of its own.`, "error"), tip(`Read it here: cat ${rawName}`)]);
  return fail([
    out(`open: nothing named "${rawName}".`, "error"),
    tip("Try `ls projects`, `ls blog`, `open contact`, or a section like `open github`."),
  ]);
}

const openCmd: Command = {
  name: "open",
  group: "Navigate",
  usage: "open <name>",
  summary: "Go to a project, article, page or home-page section (e.g. open github)",
  run: ({ env, args }) => (args[0] ? open(env, args[0]) : usage("open <project|article|page|section>")),
};

const clear: Command = {
  name: "clear",
  group: "Shell",
  usage: "clear",
  summary: "Clear the screen (Ctrl+L)",
  run: () => ok([], { effects: [{ type: "clear" }] }),
};

const exit: Command = {
  name: "exit",
  group: "Shell",
  usage: "exit",
  summary: "Close the terminal window (history is kept until you leave the page)",
  run: () => ok([out("logout")], { effects: [{ type: "close" }] }),
};

const theme: Command = {
  name: "theme",
  group: "Shell",
  usage: "theme [light|dark|toggle]",
  summary: "Switch the whole site between light and dark",
  run({ env, args }) {
    const v = args[0]?.toLowerCase();
    if (!v) return ok([row("theme", env.runtime.theme, "key"), tip("`theme light`, `theme dark` or `theme toggle`.")]);
    if (v !== "light" && v !== "dark" && v !== "toggle") return usage("theme [light|dark|toggle]");
    return withEffect([out(v === "toggle" ? "Switching theme" : `Theme: ${v}`)], { type: "theme", value: v });
  },
};

// ── Portfolio ───────────────────────────────────────────────────────────────

const whoami: Command = {
  name: "whoami",
  group: "Portfolio",
  usage: "whoami",
  summary: "Who Sahil is, in one screen",
  run: () => ok(profileLines()),
};

const major = (range?: string, parts = 1) => (range ?? "").replace(/^[^\d]*/, "").split(".").slice(0, parts).join(".") || "?";

function uptime(ms = 0): string {
  const s = Math.floor(ms / 1000);
  return s < 60 ? `${s} sec` : s < 3600 ? `${Math.floor(s / 60)} min ${s % 60} sec` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
}

const neofetch: Command = {
  name: "neofetch",
  group: "Portfolio",
  usage: "neofetch",
  summary: "System information: what this site is built with, and your visit",
  run({ env }) {
    const { runtime: r } = env;
    const d = pkg.dependencies as Record<string, string>;
    const dev = pkg.devDependencies as Record<string, string>;
    const sha = r.commit?.sha?.slice(0, 7);
    return ok([
      out("sahil@portfolio", "success"),
      out("───────────────", "muted"),
      row("OS", `Next.js ${major(d.next)} (App Router), on Vercel`, "key"),
      row("Host", "sahilbansal.net", "key"),
      row("Shell", "zsh (simulated, read-only)", "key"),
      row("Stack", `React ${major(d.react)}, TypeScript ${major(dev.typescript)}, Tailwind CSS ${major(dev.tailwindcss, 2)}`, "key"),
      row("Motion", `framer-motion ${major(d["framer-motion"])}`, "key"),
      row("Fonts", "Hanken Grotesk, Newsreader", "key"),
      row("Icons", "Material Symbols Rounded", "key"),
      row("Theme", `Desk & Paper (${r.theme})`, "key"),
      ...(r.viewport ? [row("Viewport", `${r.viewport.width}×${r.viewport.height}`, "key")] : []),
      row("Locale", `${r.locale ?? "en-US"}, ${r.timeZone ?? "UTC"}`, "key"),
      row("Uptime", `${uptime(r.uptimeMs)} (this visit)`, "key"),
      row("Packages", `${Object.keys(d).length} dependencies, ${Object.keys(dev).length} dev`, "key"),
      row("Build", sha ? `${sha}${r.commit?.ref ? ` (${r.commit.ref})` : ""}` : "local build", "key"),
      blank(),
      tip("Type `help` for everything this shell can do."),
    ]);
  },
};

const skills: Command = {
  name: "skills",
  group: "Portfolio",
  usage: "skills [keyword]",
  summary: "Skill categories, or search for a skill",
  run({ args }) {
    const q = args.join(" ").trim().toLowerCase();
    if (!q) {
      return ok([
        ...section("Skills & Expertise", SKILL_CATEGORIES.map((c) => out(`- ${c.name} (${c.skills.length} skills)`))),
        tip("`skills aws` searches; `cat skills` shows every skill with its level; `route <skill>` traces it on the skill map."),
      ]);
    }
    const all = SKILL_CATEGORIES.flatMap((c) => c.skills ?? []);
    const hits = all.filter((s) => `${s.name} ${s.description}`.toLowerCase().includes(q));
    if (!hits.length) return fail(section("Skill Search", [out(`No skills matched "${q}".`, "error"), "Try: skills aws"]));
    return ok(section(`Skill Search: ${q}`, skillLines(hits.slice(0, 8))));
  },
};

const route: Command = {
  name: "route",
  group: "Portfolio",
  usage: "route <skill>",
  summary: "Trace a skill from DevOps along the skill map",
  run({ args }) {
    const q = args.join(" ").trim();
    if (!q) return fail(section("Route", [out("usage: route <skill>", "error"), "Try: route argocd"]));
    const node = findSkillNode(q);
    if (!node) return fail(section("Route", [out(`"${q}" is not on the skill map.`, "error"), "Try: route karpenter"]));
    const chain = routeTo(node.id).chain.map((id) => {
      const n = nodeById(id);
      return n ? labelOf(n) : id;
    });
    const info = infoFor(node);
    const next = neighborsOf(node.id, 6).map(labelOf);
    return ok([
      ...section(`Route: ${labelOf(node)}`, [
        node.id === START_ID ? `${labelOf(node)} is the centre of the map.` : chain.join(" → "),
        ...(info.level ? [`Level: ${info.level}%`] : []),
        ...(info.text ? [info.text] : []),
        ...(next.length ? [`Connected: ${next.join(", ")}`] : []),
      ]),
      tip("The same map is in the Skill Dependencies section (`open graph`)."),
    ]);
  },
};

const project: Command = {
  name: "project",
  group: "Portfolio",
  usage: "project <slug>",
  summary: "A case study at a glance (`ls projects` lists the slugs)",
  run({ args }) {
    const slug = args[0]?.toLowerCase();
    if (!slug) return fail([out("usage: project <slug>", "error"), tip("`ls projects` lists them.")]);
    const p = findProject(slug);
    if (!p) return fail(section("Project", [out(`No project found for slug "${slug}".`, "error"), "Try: ls projects"]));
    return ok([...section(p.name, projectLines(p)), tip(`\`open ${slug}\` opens the full case study.`)]);
  },
};

const blog: Command = {
  name: "blog",
  group: "Portfolio",
  usage: "blog [keyword]",
  summary: "Articles: a summary, or search by keyword",
  run({ args }) {
    const q = args.join(" ").trim().toLowerCase();
    if (!q) {
      const latest = POSTS[0];
      return ok([
        ...section("Blog", [
          `${POSTS.length} articles on IaC, Kubernetes, CI/CD, security, AI infrastructure and observability.`,
          ...(latest ? [`Latest: ${latest.title} (${formatDate(latest.date)})`] : []),
        ]),
        tip("`ls blog` lists them all, `blog terraform` searches, `open blog` is the full page."),
      ]);
    }
    const hits = POSTS.filter((p) => searchText(p).includes(q));
    if (!hits.length) return fail(section("Blog Search", [out(`No articles matched "${q}".`, "error"), "Try: blog terraform"]));
    return ok([
      ...section(`Blog Search: ${q} (${hits.length})`),
      ...hits.slice(0, 6).flatMap((p) => [
        out(`- ${p.title}`),
        out(`    ${formatDate(p.date)} · ${topicOf(p).short}`, "muted"),
        out(`    ${postLink(p).replace("https://", "")}`, "muted"),
      ]),
      ...(SITE_POST_SLUGS.size ? [tip("Articles on this site open with `open <slug>`.")] : []),
    ]);
  },
};

const stats: Command = { name: "stats", group: "Portfolio", usage: "stats", summary: "Key quantified outcomes", run: () => ok(statsLines()) };

const github: Command = {
  name: "github",
  group: "Portfolio",
  usage: "github",
  summary: "GitHub profile and the live activity section",
  run: () =>
    ok(
      section("GitHub", [
        row("Profile", "github.com/sahilbnsll", "key"),
        "The contribution calendar is live on this page:",
        "  - GitHub Activity section (3D skyline)  →  open github",
        "  - Hover the GitHub card under the intro for a profile preview",
      ]),
    ),
};

const contact: Command = { name: "contact", group: "Portfolio", usage: "contact", summary: "Email, 15-minute call, socials", run: () => ok(contactLines()) };

const resume: Command = {
  name: "resume",
  group: "Portfolio",
  usage: "resume",
  summary: "Open the interactive résumé",
  run: ({ env }) => open(env, "resume"),
};

// ── Shell ───────────────────────────────────────────────────────────────────

const history: Command = {
  name: "history",
  group: "Shell",
  usage: "history",
  summary: "Commands you have run (↑ and ↓ walk through them)",
  run: ({ env }) =>
    ok(env.history.length ? env.history.map((h, i) => out(`${String(i + 1).padStart(4)}  ${h}`)) : [out("No commands yet.", "muted")]),
};

const alias: Command = {
  name: "alias",
  group: "Shell",
  usage: "alias",
  summary: "Shortcuts: ll, .., cls, hire, cv…",
  run: () => ok(Object.entries(ALIASES).map(([k, v]) => out(`alias ${k}='${v}'`))),
};

const which: Command = {
  name: "which",
  group: "Shell",
  usage: "which <command>",
  summary: "Say what a command is",
  run({ args }) {
    if (!args.length) return usage("which <command>");
    let good = true;
    const lines = args.map((a) => {
      if (ALIASES[a]) return out(`${a}: aliased to ${ALIASES[a]}`);
      if (COMMAND_MAP.has(a) || TOOL_NAMES.includes(a)) return out(`${a}: shell built-in command`);
      good = false;
      return out(`${a} not found`, "error");
    });
    return { lines, ok: good };
  },
};

const echo: Command = {
  name: "echo",
  group: "Shell",
  usage: "echo [text]",
  summary: "Print text ($USER, $HOME, $SHELL and $PWD are expanded)",
  run: ({ env, args }) =>
    ok([
      out(
        args
          .join(" ")
          .replace(/\$USER\b/g, "sahil")
          .replace(/\$HOME\b/g, HOME)
          .replace(/\$SHELL\b/g, "/bin/zsh")
          .replace(/\$PWD\b/g, env.cwd),
      ),
    ]),
};

const date: Command = {
  name: "date",
  group: "Shell",
  usage: "date",
  summary: "The current date and time",
  run: ({ env }) => ok([out((env.runtime.now ?? new Date()).toString())]),
};

const man: Command = {
  name: "man",
  group: "Shell",
  usage: "man <command>",
  summary: "Usage for a command (same as `help <command>`)",
  run: (ctx) => help.run(ctx),
};

const textOf = (ctx: Ctx) => (ctx.stdin ?? []).map(plain);

const grep: Command = {
  name: "grep",
  group: "Shell",
  usage: "grep [-irn] <text> [path]",
  summary: "Find text in files, or filter another command (ls blog | grep terraform)",
  run(ctx) {
    const { env, args, stdin } = ctx;
    const flags = args.filter((a) => /^-[a-z]+$/.test(a)).join("");
    const rest = args.filter((a) => !/^-[a-z]+$/.test(a));
    const pattern = rest[0];
    if (!pattern) return usage("grep [-irn] <text> [path]  (the text is matched literally)");
    const ci = flags.includes("i");
    const recurse = flags.includes("r");
    const numbered = flags.includes("n");
    const matches = (s: string) => (ci ? s.toLowerCase().includes(pattern.toLowerCase()) : s.includes(pattern));
    const hits: string[] = [];

    if (stdin && rest.length === 1) {
      textOf(ctx).forEach((l, i) => matches(l) && hits.push(`${numbered ? `${i + 1}:` : ""}${l}`));
    } else {
      const targets = rest.length > 1 ? rest.slice(1) : recurse ? ["."] : [];
      if (!targets.length) return usage("grep [-irn] <text> <path>");
      for (const t of targets) {
        const abs = argPath(env, t);
        const node = lookup(abs);
        if (!node) return notFound("grep", t);
        if (node.type === "dir" && !recurse) return fail(`grep: ${t}: Is a directory (use -r to search inside)`);
        const files = walk(abs, node);
        for (const f of files) {
          const rel = f.path.startsWith(env.cwd + "/") ? f.path.slice(env.cwd.length + 1) : displayPath(f.path);
          f.file.read().forEach((l, i) => {
            if (matches(plain(l))) hits.push(`${files.length > 1 ? `${rel}:` : ""}${numbered ? `${i + 1}:` : ""}${plain(l)}`);
          });
        }
      }
    }
    const shown = hits.slice(0, 40).map((h) => out(h));
    return { lines: [...shown, ...(hits.length > 40 ? [out(`… ${hits.length - 40} more`, "muted")] : [])], ok: hits.length > 0 };
  },
};

const head: Command = {
  name: "head",
  group: "Shell",
  usage: "head [-n N]",
  summary: "First lines of another command's output",
  hidden: true,
  run(ctx) {
    const i = ctx.args.indexOf("-n");
    const n = i >= 0 ? Math.max(1, Number(ctx.args[i + 1]) || 10) : 10;
    return ok((ctx.stdin ?? []).slice(0, n));
  },
};
const tail: Command = {
  name: "tail",
  group: "Shell",
  usage: "tail [-n N]",
  summary: "Last lines of another command's output",
  hidden: true,
  run(ctx) {
    const i = ctx.args.indexOf("-n");
    const n = i >= 0 ? Math.max(1, Number(ctx.args[i + 1]) || 10) : 10;
    return ok((ctx.stdin ?? []).slice(-n));
  },
};
const wc: Command = {
  name: "wc",
  group: "Shell",
  usage: "wc -l",
  summary: "Count lines of another command's output",
  hidden: true,
  run: (ctx) => ok([out(String((ctx.stdin ?? []).length))]),
};

// Things a read-only shell refuses, with the messages a real one would give.
const refusal = (name: string, kind: "write" | "edit"): Command => ({
  name,
  group: "Shell",
  usage: name,
  summary: "Not available: this shell is read-only",
  hidden: true,
  run: ({ args }) =>
    kind === "edit"
      ? fail([out(`${name}: this shell is read-only.`, "error"), tip("Read a file with `cat <file>`.")])
      : fail([out(`${name}: ${args.find((a) => !a.startsWith("-")) ?? ""}: Read-only file system`.replace(": :", ":"), "error"), ...(name === "rm" && args.join(" ").includes("/") ? [tip("Nice try.")] : [])]),
});

const sudo: Command = {
  name: "sudo",
  group: "Shell",
  usage: "sudo",
  summary: "Not available",
  hidden: true,
  run: () => fail([out("sahil is not in the sudoers file. This incident will be reported.", "error")]),
};

// ── help ────────────────────────────────────────────────────────────────────

const help: Command = {
  name: "help",
  group: "Shell",
  usage: "help [command]",
  summary: "This reference",
  run({ args }) {
    const name = args[0]?.toLowerCase();
    if (name) {
      const target = ALIASES[name] ? ALIASES[name].split(" ")[0] : name;
      const c = COMMAND_MAP.get(target);
      if (!c && !TOOL_NAMES.includes(target)) return fail(`help: no help for "${name}"`);
      if (!c) return ok([row(target, "A simulated tool: it prints what it would, nothing runs.", "key")]);
      const als = Object.entries(ALIASES).filter(([, v]) => v.split(" ")[0] === c.name).map(([k]) => k);
      return ok([row(c.usage, c.summary, "key"), ...(als.length ? [out(`aliases: ${als.join(", ")}`, "muted")] : [])]);
    }
    const groups: Command["group"][] = ["Navigate", "Portfolio", "Shell"];
    return ok([
      out("Sahil Terminal — a read-only shell over this portfolio. Commands:", "success"),
      ...groups.flatMap((g) => [
        blank(),
        out(g, "info"),
        ...COMMANDS.filter((c) => c.group === g && !c.hidden).map((c) => row(c.usage, c.summary, "key")),
      ]),
      blank(),
      out(`Simulated tools (they print what they would; nothing runs): ${TOOL_NAMES.join(" · ")}`, "muted"),
      blank(),
      out("Keys: Tab completes · ↑ ↓ history · Ctrl+L clears · Ctrl+C cancels · Esc closes · Ctrl+` toggles the window", "muted"),
      out("Chain with && or ;  ·  filter with |  (try: ls blog | grep terraform)", "muted"),
    ]);
  },
};

export const COMMANDS: Command[] = [
  ls, cd, pwd, cat, tree, openCmd,
  whoami, neofetch, skills, route, project, blog, stats, github, contact, resume,
  help, man, history, alias, which, echo, date, theme, clear, exit, grep,
  head, tail, wc, sudo,
  ...["rm", "mv", "cp", "touch", "mkdir", "chmod", "ln"].map((n) => refusal(n, "write")),
  ...["vi", "vim", "nano", "emacs"].map((n) => refusal(n, "edit")),
];

export const COMMAND_MAP = new Map(COMMANDS.map((c) => [c.name, c]));

/** Runs one parsed command (no chaining or pipes). Returns null when the command is unknown. */
export function runCommand(name: string, ctx: Ctx): Result | null {
  const c = COMMAND_MAP.get(name);
  if (c) return c.run(ctx);
  return runTool(name, ctx.args, ctx.env);
}

