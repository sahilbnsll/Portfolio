"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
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
import { sendMessage } from "@/lib/actions";
import { CONTACT_TOPICS } from "@/lib/schemas";
import { BOOKING_URL, CONTACT_EMAIL } from "@/lib/seo";
import home from "@/data/home.json";
import { sfx } from "@/lib/sfx";

const CAL_URL = BOOKING_URL;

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

  const pill =
    "inline-flex min-h-10 items-center gap-2 rounded-md border-2 border-[#15171A] bg-[#FDF8EE] px-4 text-sm font-semibold text-[#15171A] shadow-[3px_3px_0_#15171A] transition-[transform,box-shadow] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_#15171A] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#15171A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
  // A manga panel on the rust page: inked frame, hard shadow, a numbered caption in the corner.
  const panel =
    "relative rounded-md border-2 border-[#15171A] bg-[#9A3412] p-5 pt-9 shadow-[6px_6px_0_#15171A] sm:p-6 sm:pt-10 dark:bg-[#5C1E0B]";
  const caption =
    "comic-caption comic-caption-light absolute -top-3 left-4 !py-1 !text-[0.62rem]";

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className={`halftone relative overflow-hidden border-t-2 border-[#15171A] bg-[#C2410C] text-white dark:bg-[#7C2D12] ${page ? "pt-16" : ""}`}
    >
      <div
        aria-hidden
        className="contact-burst pointer-events-none absolute inset-0"
      />
      <div className="container-page relative py-20 sm:py-24">
        <div className="flex flex-wrap items-center gap-3">
          <p className="comic-caption comic-caption-light">
            {page ? "Final chapter" : "Chapter X"} — Contact
          </p>
          <p className="inline-flex items-center gap-2 rounded-full border-2 border-[#15171A] bg-[#15171A] px-3 py-1 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-white">
            <span aria-hidden className="size-2 rounded-full bg-[#86EFAC]" />
            {home.availability.label}: {home.availability.detail}
          </p>
        </div>
        <div className="relative">
          <Title
            id="contact-title"
            className="mt-6 max-w-5xl font-serif text-[clamp(2.8rem,8vw,6.75rem)] font-medium leading-[0.95] tracking-tight [text-shadow:4px_4px_0_#15171A]"
          >
            Let&rsquo;s make your on&#8209;call{" "}
            <span className="italic text-[#FCD34D]">the quiet kind.</span>
          </Title>
          <span
            aria-hidden
            className="sfx contact-sfx pointer-events-none absolute -top-4 right-0 hidden text-[clamp(3rem,7vw,6rem)] lg:block"
          >
            Ping!
          </span>
        </div>

        <div className="mt-16 grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="grid content-start gap-9 lg:col-span-5">
            {/* Panel 1: write */}
            <div className={panel}>
              <p className={caption}>Panel 1 — Write</p>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="break-all font-serif text-[clamp(1.45rem,2.7vw,2.1rem)] font-medium underline decoration-[#FCD34D] decoration-[3px] underline-offset-[10px] transition-colors hover:decoration-white"
              >
                {CONTACT_EMAIL}
              </a>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button type="button" onClick={copy} className={pill}>
                  {copied ? (
                    <Check aria-hidden className="h-4 w-4" />
                  ) : (
                    <Copy aria-hidden className="h-4 w-4" />
                  )}
                  <span aria-live="polite">
                    {copied ? "Copied!" : "Copy email"}
                  </span>
                </button>
                <a href="/resume.pdf" download className={pill}>
                  <FileDown aria-hidden className="h-4 w-4" /> Résumé (PDF)
                </a>
              </div>
            </div>

            {/* Panel 2: talk */}
            <div className={panel}>
              <p className={caption}>Panel 2 — Talk</p>
              <div className="flex flex-wrap items-center gap-5">
                <a
                  href={CAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex min-h-14 items-center gap-2.5 rounded-md border-2 border-[#15171A] bg-[#FCD34D] px-6 text-base font-bold text-[#15171A] shadow-[5px_5px_0_#15171A] transition-[transform,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#15171A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:translate-x-1 active:translate-y-1 active:shadow-[1px_1px_0_#15171A] motion-reduce:transition-none"
                >
                  <CalendarDays
                    aria-hidden
                    className="h-5 w-5 transition-transform group-hover:-rotate-12"
                  />
                  Book a 15-min call
                  <span className="sr-only">(opens cal.com in a new tab)</span>
                </a>
                <p className="speech !rounded-2xl !px-3.5 !py-2 text-sm font-semibold text-ink [--frame:21_23_26] [--paper:253_248_238] [--shade:21_23_26] ![color:#15171A]">
                  No slides, no pitch.
                </p>
              </div>
            </div>

            {/* Panel 3: follow */}
            <div className={panel}>
              <p className={caption}>Panel 3 — Follow</p>
              <ul className="-my-2 divide-y-2 divide-[#15171A]/60">
                {SOCIALS.map((s) => (
                  <li key={s.label}>
                    {/* stacked links: the card opens beside the list, never over the next link */}
                    <SocialPeek
                      platform={s.label as Platform}
                      side="inline"
                      className="flex w-full"
                    >
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex w-full items-center justify-between gap-4 py-3 transition-transform hover:translate-x-1"
                      >
                        <span className="flex items-center gap-3">
                          <span className="grid size-10 place-items-center rounded-md border-2 border-[#15171A] bg-[#FDF8EE] text-[#15171A] shadow-[2px_2px_0_#15171A] transition-[transform,background-color] group-hover:-rotate-6 group-hover:bg-[#FCD34D]">
                            <s.icon aria-hidden className="h-5 w-5" />
                          </span>
                          <span>
                            <span className="block font-mono text-[0.68rem] uppercase tracking-[0.14em] text-white/90">
                              {s.label}
                            </span>
                            <span className="block font-semibold">
                              {s.handle}
                            </span>
                          </span>
                        </span>
                        <ArrowUpRight
                          aria-hidden
                          className="h-5 w-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </SocialPeek>
                  </li>
                ))}
              </ul>
            </div>

            {/* Panel 4: find */}
            <div className={panel}>
              <p className={caption}>Panel 4 — Find</p>
              <LocationMap />
              <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.68rem] uppercase tracking-[0.12em] text-white/90">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#86EFAC]">
                  <span
                    aria-hidden
                    className="size-1.5 rounded-full bg-[#86EFAC]"
                  />{" "}
                  Online
                </span>
                <span aria-hidden>|</span>
                <span>Gurugram, IN · UTC+5:30</span>
                <span aria-hidden>|</span>
                <span>DevOps / Platform / SRE</span>
              </p>
              <p className="mt-1.5 text-xs text-white/90">
                Map data ©{" "}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2 hover:text-white"
                >
                  OpenStreetMap contributors
                </a>
                , OpenMapTiles, OpenFreeMap.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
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
  useEffect(() => {
    startedAt.current = Date.now();
    // A link can preselect the topic, e.g. "Start a project" sends ?topic=Contract%20or%20freelance.
    const asked = new URLSearchParams(window.location.search).get("topic");
    const match = CONTACT_TOPICS.find((t) => t === asked);
    if (match) setReason(match);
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
      <p className="comic-caption comic-caption-light mx-auto mb-6 block w-fit">
        Panel 5 — Your move
      </p>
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
      <p className="mx-auto mt-8 max-w-[460px] text-center font-mono text-[0.68rem] uppercase tracking-[0.12em] text-white/90">
        Write it · sign it · send it{" "}
        <span aria-hidden className="text-[#FCD34D]">
          →
        </span>{" "}
        straight to my inbox
      </p>
    </div>
  );
}
