import { describe, expect, it } from "vitest";
import { COMMANDS, COMMAND_MAP, ALIASES } from "./commands";
import { complete } from "./complete";
import { HOME, lookup, resolvePath, walk, displayPath, promptDir, childrenOf } from "./fs";
import { linkify, tokenizeCommand } from "./highlight";
import { plain } from "./lines";
import { execute, commandNames, promptText } from "./shell";
import { TOOL_NAMES } from "./tools";
import { PROJECT_SLUGS, SITE_POST_SLUGS } from "./data";
import { findSkillNode } from "./data";
import type { Env, Result } from "./types";

const env = (over: Partial<Env> = {}): Env => ({
  cwd: HOME,
  history: [],
  runtime: { theme: "dark", viewport: { width: 1280, height: 800 }, locale: "en-US", timeZone: "Asia/Calcutta", uptimeMs: 65_000, now: new Date(0) },
  ...over,
});
const text = (r: Result) => r.lines.map(plain).join("\n");
const run = (line: string, e: Env = env()) => execute(line, e);

describe("shell", () => {
  it("treats an empty line as a no-op", () => {
    expect(run("   ")).toMatchObject({ ok: true, lines: [] });
  });

  it("reports an unknown command, with a suggestion when one is close", () => {
    const r = run("lss");
    expect(r.ok).toBe(false);
    expect(text(r)).toContain("zsh: command not found: lss");
    expect(text(r)).toContain("Did you mean `ls`?");
    expect(text(run("zzzzzzzz"))).not.toContain("Did you mean");
  });

  it("chains with && (stops on failure) and ; (always continues)", () => {
    expect(text(run("cd nowhere && pwd"))).not.toContain("/Users");
    expect(text(run("cd nowhere ; pwd"))).toContain(HOME);
    const r = run("cd projects && pwd");
    expect(r.cwd).toBe(`${HOME}/projects`);
    expect(text(r)).toContain(`${HOME}/projects`);
  });

  it("pipes into grep, head and wc", () => {
    const all = run("ls blog").lines.length;
    expect(all).toBeGreaterThan(5);
    const filtered = run("ls blog | grep terraform");
    expect(filtered.ok).toBe(true);
    expect(filtered.lines.length).toBeGreaterThan(0);
    expect(filtered.lines.length).toBeLessThan(all);
    expect(text(run("ls blog | head -n 3")).split("\n")).toHaveLength(3);
    expect(text(run("ls blog | wc -l"))).toBe(String(all));
    expect(run("ls blog | grep zzzznomatch").ok).toBe(false);
  });

  it("honours quotes and rejects unterminated ones and dangling operators", () => {
    expect(text(run('echo "a  b"'))).toBe("a  b");
    expect(text(run('echo "oops'))).toContain("unmatched quote");
    expect(run("ls &&").ok).toBe(false);
    expect(run("| ls").ok).toBe(false);
  });

  it("expands aliases and lists them", () => {
    expect(run("ll").ok).toBe(true);
    expect(run("..", env({ cwd: `${HOME}/projects` })).cwd).toBe(HOME);
    expect(text(run("alias"))).toContain("alias hire='contact'");
    expect(text(run("which ll"))).toContain("aliased to ls");
    expect(text(run("which ls"))).toContain("shell built-in");
  });

  it("never throws, whatever is typed", () => {
    for (const junk of ["\u0000", "ls ../../../../..", "cat ///", "open ''", "grep", "route ()", "x".repeat(600), "&&&&", "$(whoami)", "ls -", "cd ~~"]) {
      expect(() => run(junk), junk).not.toThrow();
    }
  });

  it("refuses to write, and says so like a real shell", () => {
    expect(text(run("rm -rf /"))).toContain("Read-only file system");
    expect(text(run("sudo ls"))).toContain("not in the sudoers file");
    expect(text(run("vim about.md"))).toContain("read-only");
  });
});

describe("filesystem", () => {
  it("resolves paths like a shell", () => {
    expect(resolvePath(HOME, "projects")).toBe(`${HOME}/projects`);
    expect(resolvePath(`${HOME}/projects`, "..")).toBe(HOME);
    expect(resolvePath(HOME, "~/blog/..")).toBe(HOME);
    expect(resolvePath(HOME, "/")).toBe("/");
    expect(resolvePath(HOME, "../../..")).toBe("/");
    expect(displayPath(`${HOME}/blog`)).toBe("~/blog");
    expect(promptDir(`${HOME}/blog`)).toBe("blog");
    expect(promptText(HOME)).toBe("sahil@portfolio ~ %");
  });

  it("matches names case-insensitively, like macOS", () => {
    expect(lookup(`${HOME}/PROJECTS`)?.type).toBe("dir");
    expect(run("cd PROJECTS").cwd).toBe(`${HOME}/projects`);
  });

  it("cd reports errors the way zsh does", () => {
    expect(text(run("cd nope"))).toContain("cd: no such file or directory: nope");
    expect(text(run("cd about.md"))).toContain("cd: not a directory: about.md");
  });

  it("has one file per project, article, certification and role, all readable", () => {
    const files = walk("/", lookup("/")!);
    expect(files.length).toBeGreaterThan(40);
    for (const { path, file } of files) {
      const lines = file.read();
      expect(lines.length, path).toBeGreaterThan(0);
      expect(lines.map(plain).join("").trim().length, path).toBeGreaterThan(0);
    }
    const projects = childrenOf(lookup(`${HOME}/projects`) as never);
    expect(projects).toHaveLength(PROJECT_SLUGS.size);
  });

  it("keeps the section names older versions accepted", () => {
    expect(text(run("ls expertise"))).toBe(text(run("ls skills")));
    expect(text(run("cat skills"))).toContain("AWS");
    expect(text(run("cat experience"))).toContain("Buyogo");
    expect(text(run("cat certifications"))).toContain("AWS");
    expect(text(run("cat cost-optimization.md"))).toContain("NAT Gateway");
    expect(text(run("cat incident-01.log"))).toContain("INCIDENT REPORT #001");
  });

  it("tree counts what it draws", () => {
    const r = run("tree -L 1");
    expect(text(r)).toMatch(/\d+ directories, \d+ files/);
    expect(text(r)).toContain("├── about.md");
  });

  it("grep -r searches the content of the portfolio", () => {
    const r = run("grep -ri terraform .");
    expect(r.ok).toBe(true);
    expect(text(r)).toMatch(/\.md:/);
    expect(text(run("grep -r"))).toContain("usage");
  });
});

describe("open", () => {
  it("navigates to projects, articles and pages, and scrolls to sections", () => {
    const slug = [...PROJECT_SLUGS][0];
    expect(run(`open ${slug}`).effects).toEqual([{ type: "navigate", path: `/projects/${slug}` }]);
    const post = [...SITE_POST_SLUGS][0];
    expect(run(`open ${post}`).effects).toEqual([{ type: "navigate", path: `/blog/${post}` }]);
    expect(run("open contact").effects).toEqual([{ type: "navigate", path: "/contact" }]);
    expect(run("open #services").effects).toEqual([{ type: "scroll", id: "services" }]);
    // old section names still land on the section that replaced them
    expect(run("open #github").effects).toEqual([{ type: "scroll", id: "activity" }]);
    expect(run("open architecture").effects).toEqual([{ type: "navigate", path: "/projects/merchant-platform#architecture" }]);
    expect(run("resume").effects).toEqual([{ type: "navigate", path: "/resume" }]);
  });

  it("opens a file from a directory, and says when there is nothing to open", () => {
    const slug = [...PROJECT_SLUGS][0];
    expect(run(`open ${slug}.md`, env({ cwd: `${HOME}/projects` })).effects).toEqual([{ type: "navigate", path: `/projects/${slug}` }]);
    const r = run("open definitely-not-a-thing");
    expect(r.ok).toBe(false);
    expect(r.effects).toBeUndefined();
  });

  it("controls the window and the theme through effects", () => {
    expect(run("clear").effects).toEqual([{ type: "clear" }]);
    expect(run("exit").effects).toEqual([{ type: "close" }]);
    expect(run("theme light").effects).toEqual([{ type: "theme", value: "light" }]);
    expect(run("theme purple").ok).toBe(false);
  });
});

describe("portfolio commands", () => {
  it("whoami, stats, contact and github answer from real content", () => {
    expect(text(run("whoami"))).toContain("Sahil Bansal");
    expect(text(run("stats"))).toContain("99.99%");
    expect(text(run("contact"))).toContain("connect@sahilbansal.net");
    expect(text(run("github"))).toContain("github.com/sahilbnsll");
  });

  it("project, route, skills and blog handle hits, misses and no arguments", () => {
    const slug = [...PROJECT_SLUGS][0];
    expect(run(`project ${slug}`).ok).toBe(true);
    expect(run("project nope").ok).toBe(false);
    expect(run("project").ok).toBe(false);
    expect(text(run("route argocd"))).toContain("→");
    expect(run("route not-a-skill-xyz").ok).toBe(false);
    expect(run("skills aws").ok).toBe(true);
    expect(run("skills zzzzzz").ok).toBe(false);
    expect(run("blog terraform").ok).toBe(true);
    expect(run("blog zzzzzz").ok).toBe(false);
  });

  it("neofetch reports the real stack from package.json, and the visit", () => {
    const t = text(run("neofetch"));
    expect(t).toMatch(/OS\s+Next\.js \d+/);
    expect(t).toMatch(/React \d+, TypeScript \d+, Tailwind CSS 3\.\d/);
    expect(t).toContain("1280×800");
    expect(t).toContain("Asia/Calcutta");
    expect(t).toContain("1 min 5 sec");
    expect(t).toContain("local build");
    const built = text(run("neofetch", env({ runtime: { theme: "light", commit: { sha: "2fd41e4abcdef", ref: "master" } } })));
    expect(built).toContain("2fd41e4 (master)");
    expect(built).toContain("(light)");
  });

  it("the tips that point at other commands point at things that exist", () => {
    for (const q of ["eks", "argocd", "karpenter"]) expect(findSkillNode(q), q).toBeDefined();
    for (const slug of ["merchant-platform", "claude-superpack", "naukri-bot"]) expect(PROJECT_SLUGS.has(slug), slug).toBe(true);
  });
});

describe("simulated tools", () => {
  it("print what the real tools would, and fail honestly where there is nothing to act on", () => {
    expect(text(run("terraform plan"))).toContain("Plan: 1 to add, 0 to change, 0 to destroy.");
    expect(run("terraform plan").busyMs).toBeGreaterThan(0);
    expect(run("terraform apply").ok).toBe(false);
    expect(text(run("terraform wat"))).toContain('no command named "wat"');
    expect(text(run("kubectl get pods"))).toContain("localhost:8080 was refused");
    expect(text(run("aws sts get-caller-identity"))).toContain("Unable to locate credentials");
    expect(text(run("docker ps"))).toContain("Cannot connect to the Docker daemon");
    expect(text(run("git status"))).toContain("not a git repository");
    expect(text(run("gh repo view"))).toContain("sahilbnsll/Portfolio");
    expect(text(run("npx @sahilbnsll/claude-superpack"))).toContain("742 tokens");
    expect(text(run("python3 naukri_bot.py"))).toContain("Session exported");
  });
});

describe("help", () => {
  it("lists exactly the commands that exist, with no drift", () => {
    const helpText = text(run("help"));
    for (const c of COMMANDS.filter((c) => !c.hidden)) expect(helpText, c.name).toContain(c.usage);
    for (const t of TOOL_NAMES) expect(helpText).toContain(t);
    // Every listed command runs without "command not found".
    for (const c of COMMANDS.filter((c) => !c.hidden)) {
      expect(text(run(c.name)), c.name).not.toContain("command not found");
    }
    expect(text(run("help ls"))).toContain("ls [path]");
    expect(text(run("help ll"))).toContain("ls [path]");
    expect(run("help nope").ok).toBe(false);
    expect(COMMAND_MAP.get("man")).toBeDefined();
  });

  it("every alias points at a command that exists", () => {
    for (const [alias, target] of Object.entries(ALIASES)) {
      const first = target.split(" ")[0];
      expect(COMMAND_MAP.has(first), `${alias} → ${target}`).toBe(true);
    }
    expect(new Set(commandNames()).size).toBe(commandNames().length - commandNames().filter((n, i, a) => a.indexOf(n) !== i).length);
  });
});

describe("tab completion", () => {
  it("completes a command, and lists the choices when it is ambiguous", () => {
    expect(complete("neof", env()).value).toBe("neofetch ");
    const c = complete("c", env());
    expect(c.options).toEqual(expect.arrayContaining(["cat", "cd", "clear", "contact"]));
    expect(complete("zzz", env()).value).toBe("zzz");
  });

  it("completes paths, directories first for cd, and keeps going after a slash", () => {
    expect(complete("cd pro", env()).value).toBe("cd projects/");
    expect(complete("ls blo", env()).value).toBe("ls blog/");
    const inProjects = complete("cat projects/", env());
    expect(inProjects.options.length).toBeGreaterThan(5);
    expect(complete("cd about", env()).value).toBe("cd about"); // a file is not a directory
    expect(complete("cat ~/ab", env()).value).toBe("cat ~/about.md ");
  });

  it("completes open targets, project slugs and the argument after a chain", () => {
    expect(complete("open conta", env()).options.sort()).toEqual(["contact", "contact.md"]);
    const slug = [...PROJECT_SLUGS].find((s) => s.startsWith("merch"))!;
    expect(complete("project merch", env()).value).toBe(`project ${slug} `);
    expect(complete("cd projects && ls blo", env()).value).toBe("cd projects && ls blog/");
    expect(complete("theme d", env()).value).toBe("theme dark ");
  });
});

describe("display helpers", () => {
  it("tokenizes a command into colours that add back up to the input", () => {
    const input = 'cd projects && grep -i "terraform" ~/blog | head -n 3';
    const parts = tokenizeCommand(input);
    expect(parts.map((p) => p.text).join("")).toBe(input);
    const tone = (t: string) => parts.find((p) => p.text === t)?.tone;
    expect(tone("cd")).toBe("cmd");
    expect(tone("&&")).toBe("operator");
    expect(tone("grep")).toBe("cmd");
    expect(tone("-i")).toBe("flag");
    expect(tone('"terraform"')).toBe("string");
    expect(tone("~/blog")).toBe("path");
    expect(tone("head")).toBe("cmd");
  });

  it("links URLs, emails and the site's own domains, leaving punctuation out", () => {
    expect(linkify("Mail connect@sahilbansal.net.")).toEqual([
      { text: "Mail " },
      { text: "connect@sahilbansal.net", href: "mailto:connect@sahilbansal.net" },
      { text: "." },
    ]);
    expect(linkify("see github.com/sahilbnsll, then https://example.com/x)")).toEqual([
      { text: "see " },
      { text: "github.com/sahilbnsll", href: "https://github.com/sahilbnsll" },
      { text: ", then " },
      { text: "https://example.com/x", href: "https://example.com/x" },
      { text: ")" },
    ]);
    expect(linkify("nothing here")).toEqual([{ text: "nothing here" }]);
  });
});

describe("extended linux commands", () => {
  it("runs uname, hostname, id, env and uptime cleanly", () => {
    expect(text(run("uname"))).toContain("Linux");
    expect(text(run("uname -m"))).toBe("x86_64");
    expect(text(run("hostname"))).toContain("sahil-cloud-platform");
    expect(text(run("id"))).toContain("uid=1000(sahil)");
    expect(text(run("env"))).toContain("USER=sahil");
    expect(text(run("printenv"))).toContain("ROLE=DevOps");
    expect(text(run("uptime"))).toContain("load average");
  });

  it("handles network and system diagnostic commands", () => {
    expect(text(run("ping sahilbansal.net"))).toContain("64 bytes");
    expect(text(run("curl -I https://sahilbansal.net"))).toContain("HTTP/2 200 OK");
    expect(text(run("ps"))).toContain("next-server");
    expect(text(run("top"))).toContain("Tasks:");
    expect(text(run("df -h"))).toContain("/dev/nvme0n1p1");
    expect(text(run("free -h"))).toContain("Mem:");
  });

  it("supports text manipulation and utility commands", () => {
    expect(text(run("ls projects | sort"))).toContain("lumacv");
    expect(text(run("echo hello | uniq"))).toContain("hello");
    expect(text(run("cal"))).toContain("Su Mo Tu We Th Fr Sa");
    expect(text(run("cowsay DevOps"))).toContain("DevOps");
    expect(text(run("fortune")).length).toBeGreaterThan(10);
    expect(text(run("matrix"))).toContain("ONLINE");
    expect(text(run("weather"))).toContain("India");
  });
});

