import { REPO_URL } from "./content";
import { fail, ok, out, row, tip } from "./lines";
import type { Env, Result } from "./types";

/**
 * The DevOps tools Sahil works with, simulated. Nothing runs: each prints what the real
 * tool would, and where there is no environment to act on (no cluster, no credentials, no
 * Docker daemon) it prints the real error a visitor would get, with a pointer to where that
 * work is shown in the portfolio. Plans and examples come from the case studies on this site.
 */

export const TOOL_NAMES = ["terraform", "kubectl", "aws", "gh", "docker", "git", "npx", "claude-superpack", "python3"];

const sub = (args: string[]) => args.find((a) => !a.startsWith("-"));

function terraform(args: string[]): Result {
  const cmd = sub(args);
  if (!cmd) {
    return ok([
      out("Usage: terraform [global options] <subcommand> [args]"),
      out("Main commands: init · validate · plan · apply · fmt", "muted"),
      tip("This one is simulated. `terraform plan` shows the change from the cost-optimization write-up."),
    ]);
  }
  switch (cmd) {
    case "plan":
      return ok(
        [
          out("Terraform used the selected providers to generate the following execution plan."),
          out("Resource actions are indicated with the following symbols:"),
          out("  + create", "success"),
          out("  ~ update in-place", "warn"),
          out(""),
          out("Terraform will perform the following actions:"),
          out(""),
          out("  # aws_vpc_endpoint.s3 will be created", "muted"),
          out('  + resource "aws_vpc_endpoint" "s3" {', "success"),
          out("      + id                = (known after apply)", "success"),
          out('      + vpc_endpoint_type = "Gateway"', "success"),
          out("      + route_table_ids   = (known after apply)", "success"),
          out("    }", "success"),
          out(""),
          out("Plan: 1 to add, 0 to change, 0 to destroy.", "info"),
          tip("Simulated, from the cost-optimization write-up: a free S3 gateway endpoint so S3 traffic stops going through NAT. `cat cost-optimization.md`."),
        ],
        { busyMs: 900, busyLabel: "terraform plan" },
      );
    case "apply":
    case "destroy":
      return fail([
        out(`Error: terraform ${cmd} is disabled in this read-only shell.`, "error"),
        tip("In real life: plan in the pull request, review it, apply from CI, never from a laptop."),
      ]);
    case "validate":
      return ok([out("Success! The configuration is valid.", "success"), tip("Simulated. In CI: `terraform fmt -check && terraform validate` before every plan.")], { busyMs: 350, busyLabel: "terraform validate" });
    case "init":
      return ok([out("Terraform has been successfully initialized!", "success"), tip("Simulated.")], { busyMs: 500, busyLabel: "terraform init" });
    case "fmt":
      return ok([tip("Simulated: nothing to reformat. Good practice: `terraform fmt -check` in CI on every pull request.")]);
    default:
      return fail([out(`Terraform has no command named "${cmd}".`, "error"), out("To see all of Terraform's top-level commands, run: terraform -help", "muted")]);
  }
}

function kubectl(args: string[]): Result {
  if (!sub(args)) {
    return ok([
      out("kubectl controls the Kubernetes cluster manager."),
      out("Find more information at: https://kubernetes.io/docs/reference/kubectl/", "muted"),
    ]);
  }
  return fail(
    [
      out("The connection to the server localhost:8080 was refused - did you specify the right host or port?", "error"),
      tip("There is no cluster behind this shell. Sahil's production clusters run on EKS: `project merchant-platform`, `route eks`."),
    ],
    { busyMs: 400, busyLabel: `kubectl ${args.join(" ")}`.trim() },
  );
}

function aws(args: string[]): Result {
  const [a, b] = args.filter((x) => !x.startsWith("-"));
  if (!a) {
    return fail([
      out("usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]", "error"),
      out("To see help text, you can run:", "muted"),
      out("  aws help", "muted"),
      out("  aws <command> help", "muted"),
    ]);
  }
  if (a === "sso" || (a === "configure" && b === "sso")) {
    return ok([
      out("Named profiles and short-lived SSO sessions, never long-lived keys:"),
      out("  aws configure sso"),
      out("  aws sso login --profile dev"),
      out("  export AWS_PROFILE=dev"),
      out("  aws sts get-caller-identity"),
      tip("The pattern to follow in CI: OIDC role assumption instead of stored access keys."),
    ]);
  }
  return fail(
    [
      out("Unable to locate credentials. You can configure credentials by running \"aws configure\".", "error"),
      tip("No AWS account is attached to this shell. The pattern Sahil recommends: SSO locally, OIDC in CI (`aws sso`)."),
    ],
    { busyMs: 450, busyLabel: `aws ${a}` },
  );
}

function gh(args: string[]): Result {
  const [a, b] = args.filter((x) => !x.startsWith("-"));
  if (a === "repo" && b === "view") {
    return ok([row("name", "sahilbnsll/Portfolio", "key"), row("url", REPO_URL, "key"), tip("The source of this site.")]);
  }
  if (a === "auth" && b === "status") return fail("You are not logged into any GitHub hosts. To log in, run: gh auth login");
  if (!a) return ok([out("Work seamlessly with GitHub from the command line."), out("Try: gh repo view", "muted")]);
  return fail([out("To get started with GitHub CLI, please run:  gh auth login", "error"), tip("`gh repo view` works without logging in.")]);
}

function docker(args: string[]): Result {
  if (!sub(args)) return ok([out("Usage:  docker [OPTIONS] COMMAND"), out("A self-sufficient runtime for containers", "muted")]);
  return fail(
    [
      out("Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?", "error"),
      tip("No daemon here. A containerised platform: `project merchant-platform`."),
    ],
    { busyMs: 300, busyLabel: `docker ${args[0]}` },
  );
}

function git(args: string[], env: Env): Result {
  const cmd = sub(args);
  const sha = env.runtime.commit?.sha;
  if (cmd === "clone") return ok([out(`git clone ${REPO_URL}.git`), tip("The source of this site.")]);
  if (cmd === "remote") return ok([out(`origin\t${REPO_URL}.git (fetch)`), out(`origin\t${REPO_URL}.git (push)`)]);
  if (cmd === "log" && sha) {
    return ok([
      out(`commit ${sha}`, "warn"),
      out(`Branch: ${env.runtime.commit?.ref ?? "master"}`),
      tip("The commit this site was built from (set by Vercel at build time)."),
    ]);
  }
  return fail([
    out("fatal: not a git repository (or any of the parent directories): .git", "error"),
    tip(`This shell is not inside a repository. The site's source: ${REPO_URL.replace("https://", "")}`),
  ]);
}

const SUPERPACK = [
  "claude-superpack preview:",
  "• `npx @sahilbnsll/claude-superpack` - Status and always-on context cost",
  "• `npx @sahilbnsll/claude-superpack doctor` - Check for duplicate installs and stale v4 skills",
  "• `npx @sahilbnsll/claude-superpack install` - Install the 9 skills into ~/.claude/skills/",
  "• `npx @sahilbnsll/claude-superpack uninstall` - Remove the skills",
];

function superpack(): Result {
  return ok([...SUPERPACK.map((l) => out(l)), tip("Nine risk-tiered skills at ~742 tokens always-on, down 73% from the old 33-skill v4. `project claude-superpack`.")]);
}

function naukri(): Result {
  return ok(
    [
      out("naukri-bot preview:"),
      out("• Launching visible browser context to solve OTP..."),
      out("• Extracting persistent session cookies..."),
      out("• ✓ Session exported. Paste base64 string into Render environment.", "success"),
      tip("Session persistence bypassing OTP is crucial for 24/7 headless automation reliability. `project naukri-bot`."),
    ],
    { busyMs: 700, busyLabel: "naukri_bot" },
  );
}

/** Returns null when `name` is not a simulated tool. */
export function runTool(name: string, args: string[], env: Env): Result | null {
  switch (name) {
    case "terraform":
      return terraform(args);
    case "kubectl":
      return kubectl(args);
    case "aws":
      return aws(args);
    case "gh":
      return gh(args);
    case "docker":
      return docker(args);
    case "git":
      return git(args, env);
    case "claude-superpack":
      return superpack();
    case "npx":
      return args.some((a) => a.includes("claude-superpack")) ? superpack() : fail("npx: this shell can only run @sahilbnsll/claude-superpack");
    case "python3":
    case "python":
      return args.some((a) => /naukri_bot|export_cookies|debug_local/.test(a)) ? naukri() : fail("python3: no such script. Try: python3 naukri_bot.py");
    default:
      return null;
  }
}
