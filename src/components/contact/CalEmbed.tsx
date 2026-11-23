"use client";

import { useEffect } from "react";
import Script from "next/script";
import { useTheme } from "next-themes";
import { useNearOnce } from "@/hooks/useNearOnce";

const CAL_LINK = "sahilbansal/quick-chat-with-sahil";

/**
 * Cal.com inline booking. The loader is Cal's official snippet; theme follows the
 * site's light/dark class, and the accent matches the site.
 *
 * Mobile UI/UX optimizations:
 * - Fluid height without inner scrolling (`overflow: visible` rather than `overflow: auto`)
 *   to eliminate nested scroll-traps on touch devices.
 * - `hideEventTypeDetails: isMobile` on mobile screens to suppress redundant event headers
 *   already introduced by the section header above, letting the calendar month and time
 *   slots display immediately without clipping or vertical bloat.
 * - Dynamic theme and resize synchronization via `next-themes` and window events.
 */
export default function CalEmbed() {
  const { resolvedTheme } = useTheme();
  // Cal's scripts (about half a megabyte) load as the calendar comes near the screen, not with the
  // page; its box keeps its height meanwhile, so nothing moves when it arrives.
  const [boxRef, near] = useNearOnce<HTMLDivElement>("800px");

  useEffect(() => {
    const syncCal = () => {
      if (typeof window === "undefined") return;
      const calFn = (window as unknown as { Cal?: Function }).Cal;
      if (typeof calFn !== "function") return;

      const container = document.getElementById("my-cal-inline");
      const isMobile = window.innerWidth < 768;
      const theme = resolvedTheme === "dark" ? "dark" : "light";

      // If container exists but has no iframe yet (e.g. client route transition), re-attach inline embed
      if (container && !container.querySelector("iframe")) {
        calFn("inline", {
          elementOrSelector: "#my-cal-inline",
          calLink: CAL_LINK,
          layout: "month_view",
          theme,
        });
      }

      calFn("ui", {
        styles: { branding: { brandColor: "#10b981" } },
        hideEventTypeDetails: isMobile,
        showTimezoneWhenEventDetailsHidden: true,
        theme,
        layout: "month_view",
      });
    };

    syncCal();
    window.addEventListener("resize", syncCal);
    return () => window.removeEventListener("resize", syncCal);
  }, [resolvedTheme]);

  return (
    <>
      <div
        ref={boxRef}
        className="cal-embed-container min-h-[580px] w-full sm:min-h-[520px]"
      >
        <div
          id="my-cal-inline"
          role="region"
          aria-label="Booking calendar"
          className="min-h-[580px] w-full sm:min-h-[520px]"
        />
      </div>
      {near && (
        <Script
          id="cal-embed"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
            (function (C, A, L) {
              let p = function (a, ar) { a.q.push(ar); };
              let d = C.document;
              C.Cal = C.Cal || function () {
                let cal = C.Cal;
                let ar = arguments;
                if (!cal.loaded) {
                  cal.ns = {};
                  cal.q = cal.q || [];
                  d.head.appendChild(d.createElement("script")).src = A;
                  cal.loaded = true;
                }
                if (ar[0] === L) {
                  const api = function () { p(api, arguments); };
                  const namespace = ar[1];
                  api.q = api.q || [];
                  if (typeof namespace === "string") {
                    cal.ns[namespace] = cal.ns[namespace] || api;
                    p(cal.ns[namespace], ar);
                    p(cal, ["initNamespace", namespace]);
                  } else p(cal, ar);
                  return;
                }
                p(cal, ar);
              };
            })(window, "https://app.cal.com/embed/embed.js", "init");

            Cal("init", { origin: "https://cal.com" });

            var isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

            Cal("inline", {
              elementOrSelector: "#my-cal-inline",
              calLink: "${CAL_LINK}",
              layout: "month_view",
              theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
            });

            Cal("ui", {
              styles: { branding: { brandColor: "#10b981" } },
              hideEventTypeDetails: isMobile,
              showTimezoneWhenEventDetailsHidden: true,
              layout: "month_view",
            });
          `,
          }}
        />
      )}
    </>
  );
}

export const CAL_URL = `https://cal.com/${CAL_LINK}`;
