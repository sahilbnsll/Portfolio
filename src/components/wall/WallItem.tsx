"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Heart, Play } from "lucide-react";
import { replayTimes, type Stroke } from "@/lib/wall";
import { sfx } from "@/lib/sfx";
import { cn } from "@/lib/utils";

/** The panels this browser has given a heart, so one visitor gives one. Kept here, never sent. */
const GIVEN = "wall-hearts";
const given = (): string[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(GIVEN) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

/** Draws the panel again, line by line, in the order the visitor drew it. */
function replay(box: HTMLElement, strokes: Stroke[]) {
  const times = replayTimes(strokes);
  let delay = 0;
  const play = (el: Element, frames: Keyframe[], duration: number) => {
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(frames, { duration, delay, easing: "ease-in-out", fill: "backwards" });
  };
  box.querySelectorAll("svg [data-stroke]").forEach((line, i) => {
    const s = strokes[i];
    const time = times[i] ?? 70;
    // dashes, dots and filled shapes appear; everything else is drawn along its length
    if (!s || s.s === 1 || s.s === 2 || s.f) play(line, [{ opacity: 0 }, { opacity: 1 }], time);
    else {
      play(line, [{ opacity: 0 }, { opacity: 1, offset: 0.01 }, { opacity: 1 }], time);
      line.querySelectorAll("path").forEach((path) => {
        const n = path.getTotalLength() + 1;
        play(
          path,
          [
            { strokeDasharray: `${n} ${n}`, strokeDashoffset: n },
            { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 },
          ],
          time,
        );
      });
    }
    delay += time;
  });
  // the stamp comes down last
  const stamp = box.querySelector<SVGGElement>("svg [data-stamp]");
  if (stamp) {
    stamp.style.transformBox = "fill-box";
    stamp.style.transformOrigin = "center";
    play(stamp, [{ opacity: 0, transform: "scale(2.2) rotate(12deg)" }, { opacity: 1, transform: "scale(.94)", offset: 0.7 }, { opacity: 1, transform: "none" }], 320);
  }
}

/** One approved panel: the drawing (children), who made it, a heart and a replay. */
export default function WallItem({
  id,
  name,
  hearts,
  strokes,
  linked = true,
  children,
}: {
  id: string;
  name: string;
  hearts: number;
  strokes: Stroke[];
  /** Whether the drawing leads to its own page (not when it is on it). */
  linked?: boolean;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [mine, setMine] = useState(false);
  const [n, setN] = useState(hearts);
  const who = name || "a visitor";
  useEffect(() => setMine(given().includes(id)), [id]);

  const give = async () => {
    if (mine) return;
    setMine(true);
    setN((v) => v + 1);
    sfx("pop");
    try {
      const res = await fetch("/api/heart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      if (!res.ok) throw new Error();
      setN(((await res.json()) as { n: number }).n);
      try {
        localStorage.setItem(GIVEN, JSON.stringify([...given(), id].slice(-300)));
      } catch {
        // private mode: it still counted
      }
    } catch {
      setMine(false);
      setN((v) => v - 1);
    }
  };

  const button = "press inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 border-l-[3px] border-frame px-3 text-sm font-semibold hover:bg-panel";
  return (
    <figure className="border-[3px] border-frame bg-paper shadow-[5px_5px_0_rgb(var(--shade))]">
      <div ref={box} className="overflow-hidden">
        {linked ? (
          <Link href={`/wall/${id}`} aria-label={`Open the panel by ${who}`} className="block focus-visible:outline-offset-[-4px]">
            {children}
          </Link>
        ) : (
          children
        )}
      </div>
      <figcaption className="flex items-stretch border-t-[3px] border-frame">
        <span className="min-w-0 flex-1 self-center truncate px-3 font-semibold">{name || "No name"}</span>
        <button type="button" onClick={() => box.current && replay(box.current, strokes)} className={button} aria-label={`Watch the panel by ${who} being drawn`} title="Watch it being drawn">
          <Play aria-hidden className="size-4" />
        </button>
        <button
          type="button"
          aria-pressed={mine}
          onClick={give}
          className={cn(button, mine && "cursor-default text-accent hover:bg-transparent")}
          aria-label={`Give the panel by ${who} a heart. ${n} so far`}
        >
          <Heart aria-hidden className={cn("size-4", mine && "fill-current")} />
          <span className="tabular-nums">{n}</span>
        </button>
      </figcaption>
    </figure>
  );
}
