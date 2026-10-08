import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import CalEmbed, { CAL_URL } from "@/components/contact/CalEmbed";
import LocalTime from "@/components/contact/LocalTime";
import { CopyEmailButton, LinkedinIcon, XIcon } from "@/components/ui/contact-cards";
import socialsData from "@/data/socials.json";
import { socialSchema } from "@/lib/schemas";
import { SITE_NAME, absoluteUrl } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";

// Validated at runtime, as the old Socials row did: a malformed socials.json fails loudly.
const socials = socialSchema.parse(socialsData);

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with Sahil Bansal for DevOps engineering, platform consulting, cloud infrastructure, or speaking opportunities.",
  alternates: {
    canonical: absoluteUrl("/contact"),
  },
  openGraph: {
    title: "Contact | Sahil Bansal",
    description:
      "Get in touch with Sahil Bansal for DevOps engineering, platform consulting, cloud infrastructure, or speaking opportunities.",
    url: absoluteUrl("/contact"),
    siteName: SITE_NAME,
    type: "website",
  },
};

const EMAIL =
  socials.socials.find((s) => s.href.startsWith("mailto:"))?.href.replace(/^mailto:/, "") ?? "connect@sahilbansal.net";
const LINKEDIN = socials.socials.find((s) => s.name === "LinkedIn")?.href ?? "https://linkedin.com/in/sahilbansal24";
const LINKEDIN_HANDLE = LINKEDIN.replace(/^https?:\/\/(www\.)?linkedin\.com/, "").replace(/\/$/, "");
const X_URL = socials.socials.find((s) => s.name === "X")?.href ?? "https://x.com/sahilbansalll";
const X_HANDLE = X_URL.replace(/^https?:\/\/(www\.)?x\.com\/?/, "@");

const cardCls =
  "flex flex-col rounded-[1.5rem] border border-border/70 bg-card p-5 shadow-e1 dark:bg-card/50 sm:p-6 transition-[border-color,box-shadow] duration-quick ease-enter";

const ghostBtn =
  "touch-target inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-foreground/80 transition-colors duration-quick ease-enter hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function ContactPage() {
  return (
    <article className="flex flex-col gap-12 pb-20 pt-8 sm:gap-14 sm:pt-12">
      {/* Header */}
      <header className="relative flex flex-col items-start gap-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-32 -z-10 size-[28rem] rounded-full opacity-50 blur-3xl"
          style={{ background: "radial-gradient(circle, hsl(var(--primary) / 0.15), transparent 65%)" }}
        />
        <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-3 py-1 text-small font-medium text-foreground/80 shadow-sm backdrop-blur">
          <span className="relative flex size-2">
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
          Open to DevOps, platform and SRE roles
        </span>
        <h1 className="title">let&apos;s talk infrastructure.</h1>
        <p className="max-w-[60ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
          I&apos;m most responsive to questions about system reliability, cost optimization, scaling
          infrastructure, and DevOps challenges. Whether you&apos;re exploring collaboration, need
          infrastructure advice, or want to talk about how I can contribute to your team, I&apos;m all ears.
        </p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <li className="inline-flex items-center gap-2">
            <Icon name="schedule" size={16} />
            Replies within 24 hours
          </li>
          <li className="inline-flex items-center gap-2">
            <Icon name="location_on" size={16} />
            <span>
              India (IST)
              <span className="text-foreground/80">
                {" "}
                <LocalTime />
              </span>
            </span>
          </li>
        </ul>
      </header>

      {/* Fastest ways to reach me */}
      <section aria-label="Ways to reach me" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={cardCls}>
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-accent-text">
            <Icon name="mail" size={20} />
          </span>
          <h2 className="mt-4 text-body font-semibold text-foreground">Email</h2>
          <p className="mt-1 break-all text-sm text-muted-foreground">{EMAIL}</p>
          <div className="mt-auto flex flex-wrap items-center gap-1 pt-5">
            <CopyEmailButton email={EMAIL} />
            <a href={`mailto:${EMAIL}`} className={ghostBtn}>
              Write
              <Icon name="arrow_outward" size={14} />
            </a>
          </div>
        </div>

        <div className={cardCls}>
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-accent-text">
            <Icon name="calendar_month" size={20} />
          </span>
          <h2 className="mt-4 text-body font-semibold text-foreground">Book a call</h2>
          <p className="mt-1 text-sm text-muted-foreground">A quick 15-minute chat on Cal Video.</p>
          <div className="mt-auto flex flex-wrap items-center gap-1 pt-5">
            <a
              href="#book"
              className="inline-flex h-9 items-center rounded-md border border-input bg-background px-4 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              See open times
            </a>
            <a href={CAL_URL} target="_blank" rel="noopener noreferrer" className={ghostBtn}>
              Cal.com
              <Icon name="arrow_outward" size={14} />
            </a>
          </div>
        </div>

        <div className={cardCls}>
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#0A66C2]/10 text-[#0A66C2] dark:text-[#4f9be6]">
            <LinkedinIcon />
          </span>
          <h2 className="mt-4 text-body font-semibold text-foreground">LinkedIn</h2>
          <p className="mt-1 text-sm text-muted-foreground">{LINKEDIN_HANDLE}</p>
          <div className="mt-auto pt-5">
            <a
              href={LINKEDIN}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-input bg-background px-4 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Connect
              <Icon name="arrow_outward" size={14} />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>

        <div className={cardCls}>
          <span className="flex size-10 items-center justify-center rounded-xl bg-foreground/10 text-foreground">
            <XIcon />
          </span>
          <h2 className="mt-4 text-body font-semibold text-foreground">X (Twitter)</h2>
          <p className="mt-1 text-sm text-muted-foreground">{X_HANDLE}</p>
          <div className="mt-auto pt-5">
            <a
              href={X_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-input bg-background px-4 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Follow
              <Icon name="arrow_outward" size={14} />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
      </section>

      {/* Write */}
      <section id="message" className="grid scroll-mt-28 items-start gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
        <div className="lg:sticky lg:top-28">
          <h2 className="font-serif text-2xl tracking-wide text-foreground sm:text-3xl">Send a message</h2>
          <p className="mt-3 max-w-[44ch] text-body leading-relaxed text-muted-foreground">
            Prefer async? Write here and I&apos;ll reply by email within 24 hours.
          </p>
          <p className="mt-4 text-body text-muted-foreground">
            Rather talk it through?{" "}
            <a href="#book" className="font-medium text-foreground underline-offset-4 hover:underline">
              Book a quick call
            </a>
            .
          </p>
        </div>
        <div className={cardCls}>
          <ContactForm />
        </div>
      </section>

      {/* Book: full width so Cal.com's month view has room */}
      <section id="book" className={cn(cardCls, "scroll-mt-28 p-0 sm:p-0")}>
        <div className="flex flex-col gap-3 p-5 pb-0 sm:flex-row sm:items-end sm:justify-between sm:p-6 sm:pb-0">
          <div>
            <h2 className="font-serif text-2xl tracking-wide text-foreground sm:text-3xl">Book a call</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              A quick 15-minute chat on Cal Video. Times show in your time zone.
            </p>
          </div>
          <a href={CAL_URL} target="_blank" rel="noopener noreferrer" className={cn(ghostBtn, "self-start sm:self-auto")}>
            Open in Cal.com
            <Icon name="arrow_outward" size={14} />
          </a>
        </div>
        <div className="mt-4 overflow-hidden rounded-b-[1.5rem]">
          <CalEmbed />
        </div>
      </section>
    </article>
  );
}
