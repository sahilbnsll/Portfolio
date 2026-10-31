"use client";

import { useEffect, useState } from "react";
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
  return <span suppressHydrationWarning>{time ? `It's ${time} for me in India` : " "}</span>;
}

const LINKS = [
  { label: "Email me", href: `mailto:${CONTACT_EMAIL}` },
  { label: "Book a call", href: "https://cal.com/sahilbansal/quick-chat-with-sahil" },
  { label: "Résumé", href: "/Sahil_Bansal_Resume.pdf" },
  { label: "GitHub", href: SOCIAL_LINKS.github },
  { label: "LinkedIn", href: SOCIAL_LINKS.linkedin },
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
    const ro = new ResizeObserver(() => measurePage());
    ro.observe(page);
    return () => ro.disconnect();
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
          {LINKS.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className="mb-outro-link"
              {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {l.label}
            </a>
          ))}
        </nav>
        <p className="mb-outro-meta">
          <SahilTime />
          <span aria-hidden="true"> · </span>
          Open to DevOps, Platform &amp; SRE roles
        </p>
        <div className="mb-outro-again">
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            Back to top
          </button>
          <button
            type="button"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
              window.location.reload();
            }}
          >
            Replay the intro
          </button>
        </div>
      </div>
    </>
  );
}
