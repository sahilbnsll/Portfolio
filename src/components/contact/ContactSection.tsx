"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  FileDown,
  Github,
  Linkedin,
  Twitter,
} from "lucide-react";
import { PaperPlane, type PaperPlaneData } from "@/components/ui/paper-plane";
import { LocationMap } from "@/components/ui/expand-map";
import { SocialPeek, type Platform } from "@/components/ui/social-peek";
import Polaroid from "@/components/manga/Polaroid";
import BookCall from "./BookCall";
import { count } from "@/lib/count";
import { NOTE_KEY } from "@/lib/savings-note";
import { sendMessage } from "@/lib/actions";
import { CONTACT_TOPICS } from "@/lib/schemas";
import { CONTACT_EMAIL } from "@/lib/seo";
import home from "@/data/home.json";
import { sfx } from "@/lib/sfx";

const SOCIALS = [
  {
    label: "LinkedIn",
    handle: "in/sahilbansal24",
    href: "https://linkedin.com/in/sahilbansal24",
    icon: Linkedin,
  },
  {
    label: "GitHub",
    handle: "@sahilbnsll",
    href: "https://github.com/sahilbnsll",
    icon: Github,
  },
  {
    label: "X",
    handle: "@sahilbansalll",
    href: "https://x.com/sahilbansalll",
    icon: Twitter,
  },
];

/**
 * The contact section, on the home page and as the contact page: the big line, the
 * direct ways in, and a letter to Sahil that folds into a paper plane when it's sent. The letter
 * goes through the same server action as any form here (validation, spam checks, rate limit).
 */
export default function ContactSection({ page = false }: { page?: boolean }) {
  const [copied, setCopied] = useState(false);
  const Title = page ? "h1" : "h2";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      sfx("copy", document.activeElement);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${CONTACT_EMAIL}`;
    }
  };

  // quiet text buttons inside a panel: underlined, not boxed
  const quiet =
    "inline-flex min-h-10 items-center gap-2 font-mono text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-ink underline decoration-accent/50 decoration-2 underline-offset-[6px] transition-colors hover:decoration-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-frame";
  // each way in is a panel of one inked manga page, its name in a narration box
  const num = "narration contact-way";

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className={`halftone relative overflow-hidden border-t-2 border-[#15171A] bg-[#C2410C] text-white dark:bg-[#7C2D12] ${page ? "pt-16" : ""}`}
    >
      <div aria-hidden className="contact-burst pointer-events-none absolute inset-0" />
      <div className="container-page relative py-20 sm:py-28">
        <div className="grid items-end gap-10 lg:grid-cols-[1fr_auto]">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="comic-caption comic-caption-light">Vol. X — Contact</p>
              <p className="inline-flex items-center gap-2 rounded-full border-2 border-[#15171A] bg-[#15171A] px-3 py-1 font-mono text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-white">
                <span aria-hidden className="size-2 rounded-full bg-[#86EFAC]" />
                {home.availability.label}: {home.availability.detail}
              </p>
            </div>
            <Title
              id="contact-title"
              className="mt-8 max-w-4xl font-serif text-[clamp(2.8rem,7.4vw,6.5rem)] font-medium leading-[0.92] tracking-tight [text-shadow:4px_4px_0_#15171A]"
            >
              Let&rsquo;s make your on&#8209;call <span className="italic text-[#FCD34D]">the quiet kind.</span>
            </Title>
          </div>
          {/* Sahil himself, taped to the page, with the sound effect beside him */}
          <div className="relative w-40 justify-self-end sm:w-48 lg:w-56 xl:w-64">
            <Polaroid src="/img/sahil14.jpeg" caption="Say hi, I reply" tilt={4} sizes="(min-width: 1024px) 16rem, 12rem" />
            <span aria-hidden className="sfx contact-sfx pointer-events-none absolute -left-20 -top-6 text-[clamp(2.4rem,5vw,4.5rem)] sm:-left-24">
              Ping!
            </span>
          </div>
        </div>

        <div className="mt-16 grid gap-14 lg:grid-cols-12 lg:gap-12">
          <div className="manga-sheet contact-sheet self-start lg:col-span-6">
            <div className="manga-cell contact-cell contact-cell-wide">
              <p className={num}>Write</p>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="contact-mail font-serif text-[clamp(1.45rem,2.5vw,2.25rem)] font-medium leading-tight [overflow-wrap:anywhere]"
              >
                {CONTACT_EMAIL}
              </a>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
                <button type="button" onClick={copy} className={quiet}>
                  {copied ? <Check aria-hidden className="icon-swap h-4 w-4" /> : <Copy aria-hidden className="h-4 w-4" />}
                  <span aria-live="polite">{copied ? "Copied!" : "Copy email"}</span>
                </button>
                <a href="/resume.pdf" download className={quiet}>
                  <FileDown aria-hidden className="h-4 w-4" /> Résumé (PDF)
                </a>
              </div>
            </div>

            <div className="manga-cell contact-cell contact-cell-talk">
              <p className={num}>Talk</p>
              <div className="flex flex-wrap items-center gap-4">
                <BookCall />
                <p className="speech !rounded-2xl !px-3.5 !py-2 text-sm font-semibold">
                  No slides, no pitch.
                </p>
              </div>
            </div>

            <div className="manga-cell contact-cell">
              <p className={num}>Follow</p>
              <ul className="grid gap-2">
                {SOCIALS.map((s) => (
                  <li key={s.label}>
                    <SocialPeek platform={s.label as Platform} className="inline-flex">
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex min-h-10 items-center gap-2.5 py-1 text-base font-semibold text-ink transition-colors hover:text-accent"
                      >
                        <s.icon aria-hidden className="h-5 w-5 transition-transform group-hover:-rotate-12" />
                        <span>
                          <span className="sr-only">{s.label}: </span>
                          {s.handle}
                        </span>
                        <ArrowUpRight aria-hidden className="h-4 w-4 opacity-70 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </SocialPeek>
                  </li>
                ))}
              </ul>
            </div>

            <div className="manga-cell contact-cell contact-cell-wide">
              <p className={num}>Find</p>
              <LocationMap />
              <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803D] dark:text-[#86EFAC]">
                  <span aria-hidden className="size-1.5 rounded-full bg-current" /> Online
                </span>
                <span aria-hidden>|</span>
                <span>Gurugram, IN · UTC+5:30</span>
                <span aria-hidden>|</span>
                <span>DevOps / Platform / SRE</span>
              </p>
              <p className="mt-1.5 text-xs text-ink-2">
                Map data ©{" "}
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                  OpenStreetMap contributors
                </a>
                , OpenMapTiles, OpenFreeMap.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <LetterForm />
          </div>
        </div>
      </div>
    </section>
  );
}

function LetterForm() {
  const [reason, setReason] = useState<(typeof CONTACT_TOPICS)[number]>(
    CONTACT_TOPICS[0],
  );
  // When the letter appeared: the server rejects letters "written" faster than a person could.
  const startedAt = useRef(0);
  const [draft, setDraft] = useState<string>();
  useEffect(() => {
    startedAt.current = Date.now();
    // A link can preselect the topic, e.g. "Start a project" sends ?topic=Contract%20or%20freelance.
    const asked = new URLSearchParams(window.location.search).get("topic");
    const match = CONTACT_TOPICS.find((t) => t === asked);
    if (match) setReason(match);
    // "Send Sahil this plan" on /aws-savings leaves the opening of a letter here, once
    try {
      const note = sessionStorage.getItem(NOTE_KEY);
      if (note) setDraft(note);
      sessionStorage.removeItem(NOTE_KEY);
    } catch {}
  }, []);

  const submit = async (d: PaperPlaneData) => {
    const company = d.company?.trim();
    const form = new FormData();
    form.set("name", d.name.trim());
    form.set("email", d.email.trim());
    form.set(
      "message",
      company
        ? `${d.message.trim()}\n\n— ${d.name.trim()}, ${company}`
        : d.message.trim(),
    );
    form.set("topic", reason);
    form.set("startedAt", String(startedAt.current || Date.now()));
    // The letter's hidden "website" field is the honeypot; the server action reads it as `company`.
    form.set("company", d.website ?? "");
    try {
      const res = await sendMessage({ status: "idle" }, form);
      if (res.status === "success") {
        count("letter-sent");
        sfx("send");
        return { ok: true as const };
      }
      const fields = Object.values(res.fieldErrors ?? {}).filter(Boolean);
      return {
        ok: false as const,
        error: fields.length ? fields.join(" ") : res.message,
      };
    } catch {
      return { ok: false as const };
    }
  };

  const mailto = (d: PaperPlaneData) => {
    const company = d.company?.trim();
    const subject = `${reason}: ${d.name.trim()}${company ? ` (${company})` : ""}`;
    const body = [
      "Hi Sahil,",
      "",
      d.message.trim(),
      "",
      `${d.name.trim()}${company ? `, ${company}` : ""}`,
    ].join("\n");
    return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div>
      <p className="narration contact-way contact-way-move mx-auto mb-6 block w-fit">Your move</p>
      <fieldset className="mx-auto max-w-[460px]">
        <legend className="speech mb-5 !rounded-2xl !px-4 !py-2 text-sm font-bold [--frame:21_23_26] [--paper:253_248_238] [--shade:21_23_26] ![color:#15171A]">
          So, what&rsquo;s this about?
        </legend>
        <div className="flex flex-wrap gap-2">
          {CONTACT_TOPICS.map((r) => (
            <label
              key={r}
              className={`inline-flex min-h-10 cursor-pointer items-center rounded-md border-2 border-[#15171A] px-4 text-sm font-semibold transition-[transform,box-shadow,background-color] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white ${
                reason === r
                  ? "translate-x-0.5 translate-y-0.5 bg-[#FCD34D] text-[#15171A] shadow-[1px_1px_0_#15171A]"
                  : "bg-[#FDF8EE] text-[#15171A] shadow-[3px_3px_0_#15171A] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#15171A]"
              }`}
            >
              <input
                type="radio"
                name="reason"
                value={r}
                checked={reason === r}
                onChange={() => setReason(r)}
                className="sr-only"
              />
              {r}
            </label>
          ))}
        </div>
      </fieldset>
      <PaperPlane
        to="Sahil"
        draft={draft}
        className="mt-8"
        onSubmit={submit}
        fallbackHref={mailto}
        sentTitle="Your letter is in the air"
        sentText={(d) => (
          <>
            I&rsquo;ll read it soon and reply to{" "}
            <strong className="font-semibold text-[#15171A]">{d.email}</strong>,
            usually within two working days.
          </>
        )}
      />
      <p className="mx-auto mt-8 max-w-[460px] text-center font-mono text-[0.7rem] uppercase tracking-[0.12em] text-white/90">
        Write it · sign it · send it{" "}
        <span aria-hidden className="text-[#FCD34D]">
          →
        </span>{" "}
        straight to my inbox
      </p>
    </div>
  );
}
