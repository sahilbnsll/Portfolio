"use client";

import { useEffect, useState } from "react";
import { ArrowUp, CalendarDays, FileText, Github, Linkedin, Mail, RotateCcw, type LucideIcon } from "lucide-react";
import { CONTACT_EMAIL, SOCIAL_LINKS } from "@/lib/seo";
import { measurePage } from "@/lib/intro";

const IST = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });

/** Sahil's own time, ticking on the minute. Empty until mounted, so server and client HTML match. */
function SahilTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      const now = new Date();
      setTime(IST.format(now));
      timer = window.setTimeout(tick, 60_000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 50);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);
  return <span suppressHydrationWarning>{time ? `${time} in India` : " "}</span>;
}

const LINKS: { label: string; href: string; icon: LucideIcon; primary?: boolean }[] = [
  { label: "Email me", href: `mailto:${CONTACT_EMAIL}`, icon: Mail, primary: true },
  { label: "Book a call", href: "https://cal.com/sahilbansal/quick-chat-with-sahil", icon: CalendarDays },
  { label: "Résumé", href: "/Sahil_Bansal_Resume.pdf", icon: FileText },
  { label: "GitHub", href: SOCIAL_LINKS.github, icon: Github },
  { label: "LinkedIn", href: SOCIAL_LINKS.linkedin, icon: Linkedin },
];

/**
 * The outro's note over the closed laptop, and the ways on from it. Also keeps the page column's
 * height in a custom property (--mb-page-h), which pins the column's bottom to the window's bottom
 * while the outro plays (macbook-intro.css).
 */
export default function OutroCard() {
  useEffect(() => {
    const page = document.querySelector<HTMLElement>(".mb-page");
    if (!page) return;
    measurePage();
    // Re-measured once the page has stopped resizing: something animating its height (the GitHub
    // skyline's morph) would otherwise rewrite the property, and restyle the page, every frame.
    // The outro only needs the height by the time the footer is reached.
    let timer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measurePage, 200);
    });
    ro.observe(page);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, []);

  return (
    <>
      <div className="mb-outro-title">
        <p className="mb-kicker">$ logout · session closed</p>
        <p className="mb-name">Thanks for stopping by.</p>
        <p className="mb-role">If something here was useful, I&apos;d love to hear from you.</p>
      </div>
      <div className="mb-outro-foot">
        <nav className="mb-outro-links" aria-label="Get in touch">
          {LINKS.map(({ label, href, icon: Icon, primary }) => (
            <a
              key={label}
              href={href}
              className={primary ? "mb-outro-link mb-outro-link-primary" : "mb-outro-link"}
              {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              <Icon aria-hidden="true" />
              {label}
            </a>
          ))}
        </nav>
        <p className="mb-outro-meta">
          <span className="mb-outro-status">
            <span className="mb-outro-dot" aria-hidden="true" />
            Open to DevOps, Platform &amp; SRE roles
          </span>
          <span className="mb-outro-sep" aria-hidden="true" />
          <SahilTime />
        </p>
        <div className="mb-outro-again">
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <ArrowUp aria-hidden="true" />
            Back to top
          </button>
          <button
            type="button"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
              window.location.reload();
            }}
          >
            <RotateCcw aria-hidden="true" />
            Replay the intro
          </button>
        </div>
      </div>
    </>
  );
}
