"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, CalendarDays, Loader2, X } from "lucide-react";
import { BOOKING_URL } from "@/lib/seo";
import { count, countOnce } from "@/lib/count";
import { sfx } from "@/lib/sfx";

/**
 * "Book a 15-min call" without leaving the site: the button opens a panel with Sahil's Cal.com
 * booking page framed inside it. The frame loads only when the panel first opens (nothing is fetched
 * from Cal.com before someone asks to book). The CSP allows exactly this frame (next.config.mjs).
 * Without JavaScript, or if the frame can't load, the link still goes to Cal.com.
 */
export default function BookCall() {
  const dialog = useRef<HTMLDialogElement>(null);
  // the page's theme when the panel first opens; the calendar matches it
  const [opened, setOpened] = useState<"light" | "dark" | null>(null);
  const [loaded, setLoaded] = useState(false);
  const done = useRef(false);
  const [booked, setBooked] = useState(false);

  // Cal.com's booking page tells its parent when a booking goes through
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!/^https:\/\/(app\.)?cal\.com$/.test(e.origin)) return;
      const type = (e.data as { type?: string } | null)?.type;
      if (type === "bookingSuccessful" || type === "bookingSuccessfulV2") {
        setBooked(true);
        if (!done.current) count("booking"); // both messages can arrive for one booking
        done.current = true;
        sfx("send");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const open = (e: React.MouseEvent) => {
    const d = dialog.current;
    if (!d || typeof d.showModal !== "function") return; // no <dialog>: follow the link
    e.preventDefault();
    setOpened((t) => t ?? (document.documentElement.classList.contains("dark") ? "dark" : "light"));
    d.showModal();
    countOnce("booking-open");
    sfx("pop", e.currentTarget as HTMLElement);
  };
  const close = () => dialog.current?.close();


  return (
    <>
      <a
        href={BOOKING_URL}
        onClick={open}
        aria-haspopup="dialog"
        className="group inline-flex min-h-14 items-center gap-2.5 rounded-md border-2 border-[#15171a] bg-[#fcd34d] px-6 text-base font-bold text-[#15171a] shadow-[5px_5px_0_#15171a] transition-[transform,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#15171a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#15171a] active:translate-x-1 active:translate-y-1 active:shadow-[1px_1px_0_#15171a] motion-reduce:transition-none"
      >
        <CalendarDays aria-hidden className="h-5 w-5 transition-transform group-hover:-rotate-12" />
        Book a 15-min call
      </a>

      <dialog
        ref={dialog}
        aria-labelledby="book-title"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="book-dialog m-auto border-0 w-[min(100vw-1.5rem,64rem)] max-w-none overflow-visible bg-transparent p-0 text-ink backdrop:bg-[#15171a]/70"
      >
        <div className="relative flex h-[min(100svh-1.5rem,46rem)] flex-col rounded-md border-[3px] border-[#15171a] bg-paper shadow-[8px_8px_0_#c2410c]">
          <header className="flex items-center justify-between gap-4 border-b-2 border-frame bg-panel px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <p className="font-mono text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-accent">
                {booked ? "Booked" : "15 minutes · video call"}
              </p>
              <h2 id="book-title" className="truncate font-serif text-xl font-medium sm:text-2xl">
                {booked ? "See you then. The invite is in your inbox." : "Pick a time that suits you"}
              </h2>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <a
                href={BOOKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden min-h-10 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-ink-2 hover:text-ink sm:inline-flex"
              >
                Open on Cal.com <ArrowUpRight aria-hidden className="size-4" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <button
                type="button"
                onClick={close}
                aria-label="Close booking"
                className="grid size-10 place-items-center rounded-md border-2 border-frame bg-paper shadow-[2px_2px_0_rgb(var(--frame))] hover:bg-accent hover:text-accent-ink"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
          </header>
          <div className="relative min-h-0 flex-1 bg-paper">
            {!loaded && (
              <p role="status" className="absolute inset-0 grid place-items-center text-sm text-ink-2">
                <span className="inline-flex items-center gap-2">
                  <Loader2 aria-hidden className="size-4 animate-spin" /> Loading the calendar…
                </span>
              </p>
            )}
            {opened && (
              <iframe
                src={`${BOOKING_URL}?embed=true&embedType=inline&layout=month_view&theme=${opened}`}
                title="Book a 15-minute call with Sahil on Cal.com"
                onLoad={() => setLoaded(true)}
                className="relative size-full"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            )}
          </div>
          <p className="border-t-2 border-frame px-4 py-2 text-xs text-ink-2 sm:px-5">
            Booking runs on Cal.com: what you enter goes to Cal.com and to me.{" "}
            <a href="/privacy" className="underline underline-offset-2 hover:text-ink">
              Privacy
            </a>
          </p>
        </div>
      </dialog>
    </>
  );
}
