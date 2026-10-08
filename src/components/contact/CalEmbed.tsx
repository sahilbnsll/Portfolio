"use client";

import Script from "next/script";

const CAL_LINK = "sahilbansal/quick-chat-with-sahil";

/**
 * Cal.com inline booking. The loader is Cal's official snippet; theme follows the
 * site's light/dark class when the embed starts, and the accent matches the site.
 */
export default function CalEmbed() {
  return (
    <>
      <div className="cal-embed-container min-h-[520px] w-full">
        <div
          id="my-cal-inline"
          // Scrollable: focusable and named so keyboard users can reach and scroll it.
          tabIndex={0}
          role="region"
          aria-label="Booking calendar"
          style={{ width: "100%", height: "520px", overflow: "auto" }}
        />
      </div>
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

            Cal("inline", {
              elementOrSelector: "#my-cal-inline",
              calLink: "${CAL_LINK}",
              layout: "month_view",
              theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
            });

            Cal("ui", {
              styles: { branding: { brandColor: "#10b981" } },
              hideEventTypeDetails: false,
              layout: "month_view",
            });
          `,
        }}
      />
    </>
  );
}

export const CAL_URL = `https://cal.com/${CAL_LINK}`;
