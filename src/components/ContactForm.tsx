"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { sendEmail } from "@/lib/actions";
import { CONTACT_MESSAGE_MAX, CONTACT_TOPICS, ContactFormSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";

type Inputs = z.infer<typeof ContactFormSchema>;

const fieldBase =
  "w-full rounded-xl border bg-background/70 px-3.5 text-body text-foreground shadow-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/70 focus:border-foreground/30 focus:ring-4 focus:ring-foreground/5 disabled:opacity-60";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-small text-danger-text">
      <Icon name="error" size={14} className="shrink-0 text-danger" />
      {message}
    </p>
  );
}

/**
 * Single-column contact form: optional topic, name, email, message. Validates when
 * you leave a field, shows where the reply will go before you send, and swaps to a
 * confirmation in place once Formspree accepts it.
 */
export default function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [sent, setSent] = useState<{ name: string; email: string } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Inputs>({
    resolver: zodResolver(ContactFormSchema),
    mode: "onTouched",
    defaultValues: { topic: null, name: "", email: "", message: "" },
  });

  const email = watch("email") ?? "";
  const message = watch("message") ?? "";
  const emailLooksValid = z.string().email().safeParse(email.trim()).success;

  const onSubmit: SubmitHandler<Inputs> = async (data) => {
    setServerError(null);

    // Honeypot: real people never see or fill this field.
    const honeypot = formRef.current?.elements.namedItem("website") as HTMLInputElement | null;
    if (honeypot?.value) {
      setSent({ name: data.name, email: data.email });
      return;
    }

    const result = await sendEmail(data);
    if (result.error) {
      setServerError(
        typeof result.error === "string" && result.error
          ? `That did not send: ${result.error}. Try again, or email me directly.`
          : "That did not send. Try again in a moment, or email me directly.",
      );
      return;
    }

    setSent({ name: data.name, email: data.email });
    reset();
  };

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-start gap-4 rounded-2xl border border-primary/25 bg-primary/[0.06] p-6">
        <span className="flex size-11 items-center justify-center rounded-full bg-primary/15 text-accent-text">
          <Icon name="check_circle" size={24} />
        </span>
        <div>
          <p className="text-lg font-semibold text-foreground">Message sent</p>
          <p className="mt-1 text-body leading-relaxed text-muted-foreground">
            Thanks, {sent.name.split(" ")[0]}. I&apos;ll reply to{" "}
            <span className="font-medium text-foreground">{sent.email}</span> within 24 hours.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSent(null)}
          className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      {/* Honeypot, hidden from people and screen readers */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
      />

      <fieldset>
        <legend className="text-sm font-medium text-foreground">
          What is this about? <span className="font-normal text-muted-foreground">(optional)</span>
        </legend>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {CONTACT_TOPICS.map((topic) => (
            <label key={topic} className="relative cursor-pointer">
              <input type="radio" value={topic} {...register("topic")} className="peer sr-only" />
              <span className="touch-target inline-flex h-9 items-center rounded-full border border-border/80 bg-background/60 px-3.5 text-small font-medium text-foreground/75 transition-colors hover:border-foreground/30 hover:text-foreground peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background">
                {topic}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="contact-name" className="text-sm font-medium text-foreground">
          Your name
        </label>
        <input
          id="contact-name"
          type="text"
          autoComplete="name"
          placeholder="Alex Morgan"
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "contact-name-error" : undefined}
          className={cn(fieldBase, "mt-2 h-11", errors.name ? "border-danger/60 ring-1 ring-danger/20" : "border-border/80")}
          {...register("name")}
        />
        <FieldError id="contact-name-error" message={errors.name?.message} />
      </div>

      <div>
        <label htmlFor="contact-email" className="text-sm font-medium text-foreground">
          Email address
        </label>
        <p id="contact-email-help" className="mt-0.5 text-small text-muted-foreground">
          Only used to reply to you.
        </p>
        <input
          id="contact-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@company.com"
          aria-invalid={!!errors.email}
          aria-describedby={cn("contact-email-help", errors.email && "contact-email-error")}
          className={cn(fieldBase, "mt-2 h-11", errors.email ? "border-danger/60 ring-1 ring-danger/20" : "border-border/80")}
          {...register("email")}
        />
        <FieldError id="contact-email-error" message={errors.email?.message} />
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="contact-message" className="text-sm font-medium text-foreground">
            Message
          </label>
          <span
            id="contact-message-count"
            className={cn(
              "text-xs tabular-nums",
              message.length > CONTACT_MESSAGE_MAX ? "text-danger-text" : "text-muted-foreground",
            )}
          >
            {message.length.toLocaleString("en-US")} / {CONTACT_MESSAGE_MAX.toLocaleString("en-US")}
          </span>
        </div>
        <textarea
          id="contact-message"
          rows={6}
          placeholder="What are you working on, and how can I help?"
          aria-invalid={!!errors.message}
          aria-describedby={cn("contact-message-count", errors.message && "contact-message-error")}
          className={cn(
            fieldBase,
            "mt-2 min-h-[9.5rem] resize-y py-3 leading-relaxed",
            errors.message ? "border-danger/60 ring-1 ring-danger/20" : "border-border/80",
          )}
          {...register("message")}
        />
        <FieldError id="contact-message-error" message={errors.message?.message} />
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-sm text-danger-text"
        >
          <Icon name="error" size={16} className="mt-0.5 shrink-0 text-danger" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <Button
          type="submit"
          variant="black_white"
          size="lg"
          disabled={isSubmitting}
          loading={isSubmitting}
          className="w-full font-semibold rounded-xl"
        >
          Send message
          <Icon name="arrow_forward" size={16} className="transition-transform group-hover/button:translate-x-0.5" />
        </Button>
        <p className="text-small leading-relaxed text-muted-foreground" aria-live="polite">
          {emailLooksValid ? (
            <>
              I&apos;ll reply to <span className="font-medium text-foreground">{email.trim()}</span>.{" "}
            </>
          ) : null}
          Sending means you agree to the{" "}
          <Link href="/privacy" className="font-medium text-foreground underline-offset-4 hover:underline">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </form>
  );
}
