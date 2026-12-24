"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, RotateCcw } from "lucide-react";
import { count } from "@/lib/count";
import CopyText from "@/components/recruiter/CopyText";
import { match, SAMPLE_JOB, toLetter, toReport, VERDICT, type Match } from "@/lib/jobmatch";
import { SITE_URL } from "@/lib/seo";
import { NOTE_KEY } from "@/lib/savings-note";
import { cn } from "@/lib/utils";
import FitCells from "./FitCells";

/** A job ad in; matching experience with proof, and the gaps, out. lib/jobmatch.ts reads it in this tab. */
export default function JobMatch() {
  const id = useId();
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [m, setM] = useState<Match | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!m) return;
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [m]);

  const read = (t: string, sample = false) => {
    if (!t.trim()) {
      setError("Paste the job description first.");
      box.current?.focus();
      return;
    }
    setError("");
    setM(match(t, Date.now()));
    if (!sample) count("job-match");
  };

  if (!m)
    return (
      <form
        className="manga-sheet"
        onSubmit={(e) => {
          e.preventDefault();
          read(text);
        }}
      >
        <div className="manga-cell p-5 sm:p-8">
          <label htmlFor={`${id}-job`} className="display block text-2xl">
            The job description
          </label>
          <textarea
            id={`${id}-job`}
            ref={box}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
            rows={12}
            maxLength={30000}
            aria-invalid={Boolean(error)}
            aria-describedby={`${id}-safe${error ? ` ${id}-error` : ""}`}
            placeholder="Paste all of it, requirements included."
            className="field mt-4 resize-y leading-relaxed"
          />
          {error && (
            <p id={`${id}-error`} role="alert" className="mt-3 border-2 border-accent px-3.5 py-2.5 text-sm font-medium">
              {error}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="submit" className="btn-primary">
              Compare
            </button>
            <button type="button" className="btn-ghost" onClick={() => read(SAMPLE_JOB, true)}>
              Try an example
            </button>
            <p id={`${id}-safe`} className="text-sm text-ink-2 sm:ml-2">
              Read in your browser. Nothing is sent to me.
            </p>
          </div>
        </div>
      </form>
    );

  const v = VERDICT[m.verdict];
  const total = m.have.length + m.miss.length;
  return (
    <div>
      <section aria-labelledby={`${id}-v`} className="manga-sheet md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className={cn("manga-cell p-6 sm:p-10", (m.verdict === "strong" || m.verdict === "good") && "!bg-flood text-flood-ink")}>
          <h2 id={`${id}-v`} ref={head} tabIndex={-1} className="display text-[clamp(2.2rem,5vw,3.75rem)] outline-none">
            {v.title}
          </h2>
          <p className="mt-4 max-w-lg leading-relaxed">
            {v.says}
            {m.field && ` This ad is mostly about ${m.field}. My own field is DevOps and cloud platforms.`}
          </p>
        </div>
        <dl className="manga-cell grid content-center gap-6 p-6 sm:p-8">
          <div>
            <dt className="text-sm text-ink-2">Asked for, and here</dt>
            <dd className="display text-5xl tabular-nums">
              {m.have.length} <span className="font-sans text-lg font-semibold">of {total}</span>
              <FitCells have={m.have.length} total={total} className="mt-4" />
            </dd>
          </div>
          {m.years && (
            <div>
              <dt className="text-sm text-ink-2">Experience</dt>
              <dd className="font-semibold">
                Asks for {m.years.asked} {m.years.asked === 1 ? "year" : "years"}. I have {m.years.mine.toFixed(1)}
                {m.years.ok ? "." : ", so that's a stretch."}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        {(m.verdict === "strong" || m.verdict === "good" || m.verdict === "partial") && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              try {
                sessionStorage.setItem(NOTE_KEY, toLetter(m));
              } catch {}
              router.push("/contact");
            }}
          >
            Write to me about it <ArrowRight aria-hidden className="size-4" />
          </button>
        )}
        {m.verdict !== "unclear" && <CopyText text={toReport(m, SITE_URL)} label="Copy the result" />}
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setM(null);
            setText("");
            requestAnimationFrame(() => box.current?.focus());
          }}
        >
          <RotateCcw aria-hidden className="size-4" /> Another job
        </button>
      </div>

      <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {m.have.length > 0 && (
          <section aria-labelledby={`${id}-have`}>
            <h3 id={`${id}-have`} className="display text-3xl">
              What I can show
            </h3>
            <ul className="mt-5 border-t-2 border-frame">
              {m.have.map((t) => (
                <li key={t.id} className="grid gap-x-6 gap-y-1 border-b-2 border-frame/15 py-4 sm:grid-cols-[11rem_minmax(0,1fr)]">
                  <span className="font-bold">{t.name}</span>
                  <span className="leading-relaxed">
                    {t.have!.note}{" "}
                    <Link
                      href={t.have!.proof.href}
                      className="font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
                    >
                      {t.have!.proof.label}
                    </Link>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section aria-labelledby={`${id}-miss`}>
          <h3 id={`${id}-miss`} className="display text-3xl">
            What I&apos;d have to learn
          </h3>
          {m.miss.length ? (
            <ul className="mt-5 border-t-2 border-frame">
              {m.miss.map((t) => (
                <li key={t.id} className="border-b-2 border-frame/15 py-4">
                  <span className="block font-bold">{t.name}</span>
                  <span className="text-ink-2">{t.near ? `Closest I have: ${t.near}` : "Nothing close. Not my field."}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 border-t-2 border-frame pt-4 leading-relaxed text-ink-2">
              Nothing I spotted. The ad may ask for things this list doesn&apos;t know, so ask me about those.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
