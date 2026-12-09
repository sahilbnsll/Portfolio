"use client";

import { useEffect, useState } from "react";

const fmt = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** "Right now": where I work, where I am, and my local time (updated each minute, not each second). */
export default function RightNow({ working, based }: { working: string; based: string }) {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setTime(fmt.format(new Date()).toLowerCase());
    tick();
    let id = 0;
    // Line the updates up with the minute, then once a minute.
    const first = window.setTimeout(() => {
      tick();
      id = window.setInterval(tick, 60_000);
    }, 60_000 - (Date.now() % 60_000));
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  return (
    <div>
      <h2 className="eyebrow mb-4">Right now</h2>
      <dl className="space-y-1.5 text-sm">
        <div className="flex gap-2">
          <dt className="w-20 shrink-0 text-ink-2">Working at</dt>
          <dd className="text-ink">{working}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-20 shrink-0 text-ink-2">Based in</dt>
          <dd className="text-ink">{based}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-20 shrink-0 text-ink-2">Local time</dt>
          <dd className="font-mono tabular-nums text-ink" suppressHydrationWarning>
            {time ?? "--:--"} IST
          </dd>
        </div>
      </dl>
    </div>
  );
}
