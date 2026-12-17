import Scene from "@/components/manga/Scene";
import Polaroid from "@/components/manga/Polaroid";
import OpenTerminalButton from "@/components/terminal/OpenTerminalButton";
import TryCommands from "@/components/terminal/TryCommands";
import { execute, promptText } from "@/lib/terminal/shell";
import { HOME } from "@/lib/terminal/fs";
import type { TLine } from "@/lib/terminal/types";

/** The session the chapter types out. Real commands, run through the site's own shell at build time. */
const SESSION = ["whoami", "ls"];
const MAX_LINES = 7;
/** One tap each, run in the real terminal: a page, the numbers, a request path. */
const TRY = ["cat about.md", "stats", "route argocd"];

function text(l: TLine): string {
  if (l.kind === "row") return `${l.name.padEnd(22)}${l.desc ?? ""}`;
  return l.text;
}

/**
 * Chapter VI, at night. Not a box of copy about the terminal but the terminal itself: a window
 * that types out a short real session as it comes into view, and a button to carry on in it.
 */
export default function TerminalChapter() {
  const prompt = promptText(HOME);
  let delay = 0.2;
  const steps = SESSION.map((cmd) => {
    const lines = execute(cmd, {
      cwd: HOME,
      history: [],
      runtime: { theme: "dark" },
    })
      .lines.filter((l) => l.kind !== "tip" && !(l.kind === "out" && !l.text))
      .slice(0, MAX_LINES);
    const at = delay;
    delay += 1.1;
    return { cmd, lines, at };
  });

  return (
    <section
      id="terminal"
      aria-labelledby="terminal-title"
      className="ch-night relative isolate overflow-hidden bg-night py-24 text-night-ink sm:py-32"
    >
      <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:items-center">
        <div>
          <p className="comic-caption">Vol. VI — For the terminal-minded</p>
          <h2
            id="terminal-title"
            className="display mt-6 text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.95]"
          >
            Prefer a shell?{" "}
            <span className="italic text-accent">
              Explore the site from one.
            </span>
          </h2>
          <p className="mt-6 max-w-md opacity-80">
            Every page of this site, read-only, from a prompt:{" "}
            <code className="font-mono">cd</code> into projects,{" "}
            <code className="font-mono">cat</code> a case study,{" "}
            <code className="font-mono">grep</code> across everything.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <OpenTerminalButton
              tone="accent"
              className="!shadow-[3px_3px_0_#f4efe4]"
            />
            <span className="text-sm opacity-80">
              or press <kbd className="ch-key">Ctrl</kbd> <kbd className="ch-key">`</kbd> anywhere
            </span>
          </div>
          <TryCommands commands={TRY} className="mt-7" />
          <p aria-hidden className="ch-burst ch-night-sfx mt-10">
            <span className="sfx">Clack clack!</span>
          </p>
        </div>

        {/* a picture of the shell, not the shell: the real one opens from the button. A snapshot
            from a night at camp is hangs off its bottom edge, never over the text */}
        <div className="relative">
          <Polaroid
            src="/img/sahil9.jpeg"
            caption="Offline, for once"
            tilt={6}
            sizes="9rem"
            className="absolute -right-4 top-[calc(100%-3.5rem)] z-20 hidden w-32 xl:block"
          />
          <Scene
            progress={false}
            className="ch-term relative z-10 overflow-hidden rounded-md border-2 border-[#0b0a09] bg-term shadow-[8px_8px_0_rgb(var(--accent))]"
          >
            <div
              aria-hidden
              className="flex h-9 items-center gap-1.5 border-b-2 border-[#0b0a09] bg-term-chrome px-3"
            >
              <span className="size-3 rounded-full border-[1.5px] border-[#0b0a09] bg-[#ff5f57]" />
              <span className="size-3 rounded-full border-[1.5px] border-[#0b0a09] bg-[#febc2e]" />
              <span className="size-3 rounded-full border-[1.5px] border-[#0b0a09] bg-[#28c840]" />
              <span className="ml-auto border-2 border-[#0b0a09] bg-[#f4efe4] px-1.5 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-[#15171a]">
                sahil — zsh
              </span>
            </div>
            <div className="term-tone min-h-[22rem] space-y-1 overflow-x-auto px-4 py-4 font-mono text-[0.78rem] leading-relaxed text-term-fg">
              {steps.map((s) => (
                <div key={s.cmd} className="space-y-0.5">
                  <p
                    className="ch-term-line"
                    style={{ "--d": s.at } as React.CSSProperties}
                  >
                    <span className="text-term-accent">{prompt}</span>{" "}
                    <span className="ch-term-cmd font-medium text-term-accent">
                      {s.cmd}
                    </span>
                  </p>
                  {s.lines.map((l, i) => (
                    <p
                      key={i}
                      className={`ch-term-line ch-term-out ${l.kind === "heading" ? "font-semibold text-term-info" : l.kind === "row" && l.style === "dir" ? "text-term-info" : ""}`}
                      style={{ "--d": s.at + 0.75 } as React.CSSProperties}
                    >
                      {text(l)}
                    </p>
                  ))}
                </div>
              ))}
              <p
                className="ch-term-line ch-term-out"
                style={{ "--d": delay } as React.CSSProperties}
              >
                <span className="text-term-accent">{prompt}</span>{" "}
                <span
                  aria-hidden
                  className="term-cursor inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-term-accent"
                />
              </p>
            </div>
          </Scene>
        </div>
      </div>
    </section>
  );
}
