"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { ArrowUpRight, CalendarDays, Check, CornerDownRight, FileDown, Send, SquareTerminal } from "lucide-react";
import type { ChatAction, MessageDraft } from "@/lib/chat-actions";
import { count } from "@/lib/count";
import { sendMessage, type ContactState } from "@/lib/actions";
import { useTerminal } from "@/contexts/TerminalContext";
import { CONTACT_MESSAGE_MAX } from "@/lib/schemas";

const CAL_DEFAULT = "sahilbansal/quick-chat-with-sahil";

const pill =
  "inline-flex min-h-9 items-center gap-1.5 rounded-md border-2 border-frame bg-paper px-3.5 py-1.5 text-[0.8rem] font-medium text-ink shadow-[2px_2px_0_rgb(var(--shade))] transition-[transform,box-shadow] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0_rgb(var(--shade))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** The buttons under an assistant reply. Each one waits for a click. `onAsk` (latest reply only) sends a follow-up. */
export default function ChatActions({ actions, onLeave, onAsk }: { actions: ChatAction[]; onLeave: () => void; onAsk?: (q: string) => void }) {
  const { open } = useTerminal();
  const buttons = actions.filter((a) => a.type === "navigate" || a.type === "download_resume" || a.type === "book_call" || a.type === "open_terminal");
  const messages = actions.filter((a): a is Extract<ChatAction, { type: "message" }> => a.type === "message");
  const cases = actions.filter((a): a is Extract<ChatAction, { type: "case_study" }> => a.type === "case_study");
  const questions = actions.flatMap((a) => (a.type === "suggest" ? a.questions : [])).slice(0, 3);
  if (!actions.length) return null;

  return (
    <div className="mt-3 space-y-3">
      {cases.slice(0, 2).map((a) => (
        <CaseStudyCard key={a.slug} slug={a.slug} onLeave={onLeave} />
      ))}
      {buttons.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {buttons.map((a, i) => {
            switch (a.type) {
              case "navigate":
                return (
                  <Link key={i} href={a.path} onClick={onLeave} className={pill}>
                    {a.label ?? "Open"} <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
                  </Link>
                );
              case "download_resume":
                return (
                  <a key={i} href="/resume.pdf" download className={pill}>
                    <FileDown aria-hidden className="h-3.5 w-3.5" /> {a.label ?? "Download résumé (PDF)"}
                  </a>
                );
              case "book_call":
                return (
                  <a key={i} href={`https://cal.com/${a.calLink ?? CAL_DEFAULT}`} target="_blank" rel="noopener noreferrer" className={pill}>
                    <CalendarDays aria-hidden className="h-3.5 w-3.5" /> {a.label ?? "Book a 15-min call"}
                    <span className="sr-only"> (opens cal.com in a new tab)</span>
                  </a>
                );
              case "open_terminal":
                return (
                  <button
                    key={i}
                    type="button"
                    className={pill}
                    onClick={() => {
                      onLeave();
                      open();
                    }}
                  >
                    <SquareTerminal aria-hidden className="h-3.5 w-3.5" /> {a.label ?? "Open the terminal"}
                  </button>
                );
              default:
                return null;
            }
          })}
        </div>
      )}
      {messages.slice(0, 1).map((a, i) => (
        <MessageCard key={i} hiring={a.hiring} draft={a.draft} />
      ))}
      {onAsk && questions.length > 0 && (
        <ul aria-label="Ask next" className="flex flex-col items-start gap-1.5">
          {questions.map((q) => (
            <li key={q}>
              <button
                type="button"
                onClick={() => onAsk(q)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-dashed border-ink-3/60 px-2.5 py-1.5 text-left text-[0.8rem] text-ink-2 transition-colors hover:border-accent hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <CornerDownRight aria-hidden className="h-3.5 w-3.5 shrink-0 text-accent" />
                {q}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type CaseCard = { name: string; category: string; results: string[]; href: string; image?: string };
let cardsLoad: Promise<Record<string, CaseCard>> | null = null;
/** The case-study card data, fetched once per visit (src/app/api/chat/cards). */
const loadCards = (): Promise<Record<string, CaseCard>> =>
  (cardsLoad ??= fetch("/api/chat/cards")
    .then((r): Promise<Record<string, CaseCard>> | Record<string, CaseCard> => (r.ok ? r.json() : {}))
    .catch((): Record<string, CaseCard> => {
      cardsLoad = null;
      return {};
    }));

/** A case study the assistant pointed to: picture, category, name and two results, as a link. */
function CaseStudyCard({ slug, onLeave }: { slug: string; onLeave: () => void }) {
  const [card, setCard] = useState<CaseCard | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    loadCards().then((cards) => live && setCard(cards[slug] ?? null));
    return () => {
      live = false;
    };
  }, [slug]);
  // Unknown slug: no card (the reply's text still names the project).
  if (card === null) return null;
  if (!card) return <div aria-hidden className="h-[4.5rem] animate-pulse rounded-md border-2 border-frame/30 bg-panel" />;
  return (
    <Link
      href={card.href}
      onClick={onLeave}
      className="group flex gap-3 rounded-md border-2 border-frame bg-paper p-2.5 shadow-[2px_2px_0_rgb(var(--shade))] transition-[transform,box-shadow] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0_rgb(var(--shade))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {card.image && (
        // eslint-disable-next-line @next/next/no-img-element -- a fixed 128px copy from img-opt
        <img src={card.image} alt="" width={64} height={64} loading="lazy" className="size-16 shrink-0 rounded-sm border-2 border-frame object-cover" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-mono text-[0.7rem] font-bold uppercase tracking-[0.14em] text-ink-3">{card.category}</span>
        <span className="mt-0.5 block text-[0.85rem] font-semibold leading-snug text-ink group-hover:text-accent">{card.name}</span>
        {card.results.length > 0 && (
          <span className="mt-1 block text-[0.75rem] leading-snug text-ink-2">{card.results.join(" · ")}</span>
        )}
      </span>
      <ArrowUpRight aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ink-3 group-hover:text-accent" />
    </Link>
  );
}

function opening(hiring: boolean, d: MessageDraft): string {
  if (d.message) return d.message;
  if (!hiring) return "";
  const role = d.role ? ` a ${d.role} role` : " a role";
  const at = d.company ? ` at ${d.company}` : "";
  return `Hi Sahil, I'm hiring for${role}${at} and would like to talk.`;
}

/** A message the visitor checks, completes and sends; it goes through the contact form's checks. */
function MessageCard({ hiring, draft }: { hiring: boolean; draft: MessageDraft }) {
  const id = useId();
  const [state, action] = useActionState<ContactState, FormData>(sendMessage, { status: "idle" });
  const [startedAt, setStartedAt] = useState("");
  const [text, setText] = useState(() => opening(hiring, draft));
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => setStartedAt(String(Date.now())), []);
  useEffect(() => {
    if (state.status !== "idle") status.current?.focus();
    if (state.status === "success") count("letter-sent");
  }, [state]);

  if (state.status === "success") {
    return (
      <p ref={status} tabIndex={-1} role="status" className="flex items-start gap-2 rounded-md border-2 border-frame bg-panel p-3 text-sm text-ink outline-none">
        <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-ok" /> Sent. Sahil reads every message and replies by email.
      </p>
    );
  }

  const err = state.fieldErrors ?? {};
  const field = "field !py-2 !text-sm";
  return (
    <form action={action} aria-labelledby={`${id}-t`} className="space-y-2.5 rounded-md border-2 border-frame bg-panel p-3" noValidate>
      <p id={`${id}-t`} className="text-[0.8rem] font-semibold text-ink">
        {hiring ? "Send Sahil the role" : "Send Sahil a message"}
      </p>
      <input type="hidden" name="startedAt" value={startedAt} />
      {hiring && <input type="hidden" name="topic" value="Full-time role" />}
      <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
        <label>
          Company website
          <input type="text" name="company" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <Field id={`${id}-n`} label="Your name" error={err.name}>
        <input
          id={`${id}-n`}
          name="name"
          required
          maxLength={100}
          autoComplete="name"
          defaultValue={state.values?.name ?? draft.name ?? ""}
          aria-invalid={!!err.name || undefined}
          aria-describedby={err.name ? `${id}-n-e` : undefined}
          className={field}
        />
      </Field>
      <Field id={`${id}-e`} label="Your email" error={err.email}>
        <input
          id={`${id}-e`}
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          defaultValue={state.values?.email ?? draft.email ?? ""}
          aria-invalid={!!err.email || undefined}
          aria-describedby={err.email ? `${id}-e-e` : undefined}
          className={field}
        />
      </Field>
      <Field id={`${id}-m`} label="Message" error={err.message}>
        <textarea
          id={`${id}-m`}
          name="message"
          required
          rows={3}
          maxLength={CONTACT_MESSAGE_MAX}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={!!err.message || undefined}
          aria-describedby={err.message ? `${id}-m-e` : undefined}
          className={`${field} resize-none`}
        />
      </Field>
      {state.status === "error" && state.message && (
        <p ref={status} tabIndex={-1} role="alert" className="text-[0.8rem] text-red-700 outline-none dark:text-red-400">
          {state.message}
        </p>
      )}
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.7rem] text-ink-3">Goes to Sahil&apos;s inbox. Nothing sends until you press Send.</p>
        <SendButton />
      </div>
    </form>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[0.7rem] font-medium text-ink-2">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-e`} className="mt-1 text-[0.7rem] text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

function SendButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-primary !min-h-9 shrink-0 !px-4 !py-1.5 !text-[0.8rem] disabled:opacity-60">
      <Send aria-hidden className="h-3.5 w-3.5" /> {pending ? "Sending…" : "Send"}
    </button>
  );
}
