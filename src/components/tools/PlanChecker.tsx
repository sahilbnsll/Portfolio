"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FileUp, RotateCcw } from "lucide-react";
import { count } from "@/lib/count";
import {
  MAX_PLAN_BYTES,
  parsePlan,
  PlanError,
  review,
  SAMPLE_PLAN,
  toComment,
  VERDICT,
  type Action,
  type Finding,
  type Level,
  type Plan,
  type Review,
} from "@/lib/tfplan";
import { cn } from "@/lib/utils";
import CopyButton, { Code } from "./CopyButton";

const LEVEL: Record<Level, { word: string; many: string; box: string }> = {
  stop: { word: "Stop", many: "Read these first", box: "bg-accent text-accent-ink" },
  look: { word: "Look", many: "Look twice", box: "bg-flood text-flood-ink" },
  note: { word: "Note", many: "Good to know", box: "bg-panel text-ink" },
};
const VERB: Partial<Record<Action, string>> = {
  create: "Create",
  update: "Change",
  replace: "Replace",
  delete: "Delete",
  read: "Read",
  forget: "Stop managing",
};

type Done = { plan: Plan; result: Review; sample: boolean };

/** Paste or drop a Terraform plan; lib/tfplan.ts reads it in this tab and nothing is uploaded. */
export default function PlanChecker({ url }: { url: string }) {
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const verdict = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!done) return;
    verdict.current?.focus({ preventScroll: true });
    verdict.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [done]);

  const read = (input: string, sample = false) => {
    try {
      const plan = parsePlan(input);
      setDone({ plan, result: review(plan), sample });
      setError("");
      setText("");
      if (!sample) count("plan-check");
    } catch (e) {
      setError(e instanceof PlanError ? e.message : "Something in this plan tripped the reader. Try the JSON from `terraform show -json tfplan`.");
    }
  };
  const open = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_PLAN_BYTES) return setError("This file is over 12 MB. Check one module at a time with `-target`.");
    try {
      read(await f.text());
    } catch {
      setError("The browser couldn't open this file. Paste its contents instead.");
    }
  };

  if (done)
    return (
      <Report
        done={done}
        url={url}
        titleRef={verdict}
        onAgain={() => {
          setDone(null);
          requestAnimationFrame(() => box.current?.focus());
        }}
      />
    );

  return (
    <div className="manga-sheet lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <form
        className="manga-cell min-w-0 p-5 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          read(text);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void open(e.dataTransfer.files[0]);
        }}
      >
        <label htmlFor={`${id}-plan`} className="display block text-2xl">
          Your plan
        </label>
        <p id={`${id}-help`} className="mt-2 text-sm text-ink-2">
          Paste what <code className="font-mono text-[0.9em] text-ink">terraform plan</code> printed, or drop the JSON file here.
        </p>
        <textarea
          id={`${id}-plan`}
          ref={box}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
          rows={12}
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          aria-describedby={error ? `${id}-error` : `${id}-help`}
          aria-invalid={Boolean(error)}
          placeholder={'  # aws_db_instance.orders must be replaced\n-/+ resource "aws_db_instance" "orders" {'}
          className={cn("field mt-4 resize-y !font-mono !text-xs leading-relaxed max-sm:!text-base", over && "border-accent bg-panel")}
        />
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-3 border-2 border-accent px-3.5 py-2.5 text-sm font-medium">
            {error}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="submit" className="btn-primary">
            Check my plan
          </button>
          <button type="button" className="btn-ghost" onClick={() => file.current?.click()}>
            <FileUp aria-hidden className="size-4" /> Open a file
          </button>
          <input
            ref={file}
            type="file"
            accept=".json,.txt,.log,.out"
            className="hidden"
            onChange={(e) => void open(e.target.files?.[0]).then(() => (e.target.value = ""))}
          />
          <button
            type="button"
            className="btn text-ink underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
            onClick={() => read(SAMPLE_PLAN, true)}
          >
            Try a bad one
          </button>
        </div>
      </form>
      <div className="manga-cell min-w-0 space-y-5 !bg-panel p-5 sm:p-8">
        <h2 className="display text-2xl">The full version</h2>
        <p className="text-sm leading-relaxed text-ink-2">
          The text leaves out attributes that don&apos;t change. The JSON has them all, so it catches a little more.
        </p>
        <Code title="Save the plan as JSON" code={"terraform plan -out=tfplan\nterraform show -json tfplan > plan.json"} />
        <p className="border-t-2 border-frame/15 pt-5 text-sm leading-relaxed">
          <strong className="font-semibold">It stays with you.</strong> A plan can hold passwords, so this page reads it in your browser. It
          isn&apos;t uploaded, saved or put in a link.
        </p>
      </div>
    </div>
  );
}

function Report({
  done,
  url,
  titleRef,
  onAgain,
}: {
  done: Done;
  url: string;
  titleRef: React.RefObject<HTMLHeadingElement | null>;
  onAgain: () => void;
}) {
  const { plan, result, sample } = done;
  const says = VERDICT[result.verdict];
  const tally = [
    ["Create", result.counts.create],
    ["Change", result.counts.update],
    ["Replace", result.counts.replace],
    ["Delete", result.counts.delete],
  ] as const;
  const real = plan.changes.filter((c) => c.action !== "no-op" && c.action !== "read");
  const levels = (["stop", "look", "note"] as const)
    .map((l) => [l, result.findings.filter((f) => f.level === l)] as const)
    .filter(([, f]) => f.length);

  return (
    <div>
      <section aria-labelledby="plan-verdict" className="manga-sheet md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className={cn("manga-cell p-6 sm:p-10", result.verdict === "stop" ? "!bg-flood text-flood-ink" : "")}>
          {sample && <p className="mb-3 text-sm font-semibold">A made-up plan, to show how it reads</p>}
          <h2 id="plan-verdict" ref={titleRef} tabIndex={-1} className="display text-[clamp(2.2rem,5vw,3.75rem)] outline-none">
            {says.title}
          </h2>
          <p className="mt-4 max-w-lg leading-relaxed">{says.says}</p>
        </div>
        <dl className="manga-cell grid grid-cols-4 content-center gap-y-5 p-5 text-center sm:p-8 md:grid-cols-2">
          {tally.map(([name, n]) => (
            <div key={name} className="flex flex-col-reverse">
              <dt className="text-sm text-ink-2">{name}</dt>
              <dd className={cn("display text-4xl tabular-nums sm:text-5xl", n > 0 && (name === "Delete" || name === "Replace") && "text-accent")}>
                {n}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn-primary" onClick={onAgain}>
          <RotateCcw aria-hidden className="size-4" /> Check another
        </button>
        {result.findings.length > 0 && <CopyButton text={() => toComment(result, url)}>Copy for the pull request</CopyButton>}
      </div>

      <div className="mt-12 space-y-12">
        {levels.map(([level, found]) => (
          <section key={level} aria-labelledby={`plan-${level}`}>
            <h3 id={`plan-${level}`} className="display text-2xl sm:text-3xl">
              {LEVEL[level].many} <span className="font-sans text-base font-semibold text-ink-2">{found.length}</span>
            </h3>
            <ol className="mt-5 border-t-2 border-frame">
              {found.map((f, i) => (
                <Row key={`${f.address}-${f.title}-${i}`} f={f} />
              ))}
            </ol>
          </section>
        ))}
        {real.length > 0 && (
          <details className="group">
            <summary className="w-fit cursor-pointer py-1 font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">
              All {real.length} {real.length === 1 ? "change" : "changes"}
            </summary>
            <ul className="mt-4 columns-1 gap-10 text-sm lg:columns-2">
              {real.map((c) => (
                <li key={c.address} className="grid break-inside-avoid grid-cols-[7rem_minmax(0,1fr)] gap-3 border-b border-line py-2">
                  <span className={c.action === "delete" || c.action === "replace" ? "font-semibold text-accent" : "text-ink-2"}>
                    {VERB[c.action]}
                  </span>
                  <span className="break-words font-mono text-xs leading-relaxed">{c.address}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
}

/** Backticks in the engine's sentences become code. */
function Said({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`)/).map((part, i) =>
        part.startsWith("`") ? (
          <code key={i} className="break-words bg-panel px-1 font-mono text-[0.88em]">
            {part.slice(1, -1)}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}

function Row({ f }: { f: Finding }) {
  return (
    <li className="grid gap-x-8 gap-y-3 border-b-2 border-frame/15 py-6 md:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1fr)]">
      <span className={cn("h-fit w-fit border-2 border-frame px-2 py-0.5 text-sm font-bold", LEVEL[f.level].box)}>{LEVEL[f.level].word}</span>
      <div className="min-w-0">
        <h4 className="text-lg font-bold leading-snug">{f.title}</h4>
        <p className="mt-1 break-words font-mono text-xs text-ink-2">{f.address}</p>
        <p className="mt-3 leading-relaxed">
          <Said text={f.why} />
        </p>
      </div>
      <div className="min-w-0">
        <p className="leading-relaxed text-ink-2">
          <Said text={f.check} />
        </p>
        {f.code && (
          <div className="mt-3">
            <Code
              title={f.code.startsWith("moved") ? "Add this" : f.code.startsWith("terraform") ? "Run this" : "Inside the resource"}
              code={f.code}
            />
          </div>
        )}
      </div>
    </li>
  );
}
