"use client";

import { useId, useRef, useState } from "react";
import { Download, Eraser, Undo2 } from "lucide-react";
import { count } from "@/lib/count";
import { H, INKS, MAX_NUMBERS, MAX_STROKES, NAME_MAX, SPOTS, STAMPS, toPath, W, WIDTHS, type Stroke } from "@/lib/wall";
import { sfx } from "@/lib/sfx";
import { cn } from "@/lib/utils";
import Drawing from "./Drawing";

const INK_NAMES = ["Black", "Orange", "White"];
const NIB_NAMES = ["Fine", "Medium", "Brush"];
const clampTo = (n: number, hi: number) => Math.max(0, Math.min(hi, Math.round(n)));

/** One panel to draw in, the tools beside it, and a button that hands it to Sahil. */
export default function DrawPad({ open }: { open: boolean }) {
  const id = useId();
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [ink, setInk] = useState(0);
  const [nib, setNib] = useState(1);
  const [name, setName] = useState("");
  const [state, setState] = useState<"draw" | "sending" | "sent">("draw");
  const [message, setMessage] = useState("");
  const pad = useRef<SVGSVGElement>(null);
  const live = useRef<{ stroke: Stroke; pointer: number } | null>(null);
  const line = useRef<SVGPathElement>(null);
  const spot = useRef(0);
  const used = strokes.reduce((n, s) => n + s.p.length, 0);
  const full = strokes.length >= MAX_STROKES || used >= MAX_NUMBERS - 400;

  const at = (e: React.PointerEvent) => {
    const r = pad.current!.getBoundingClientRect();
    return [clampTo(((e.clientX - r.left) / r.width) * W, W), clampTo(((e.clientY - r.top) / r.height) * H, H)];
  };
  // the line being drawn is painted straight onto the page; React hears about it when the pen lifts
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0 || live.current || full || state === "sending") return;
    e.preventDefault();
    pad.current!.setPointerCapture(e.pointerId);
    live.current = { stroke: { c: ink, w: nib, p: at(e) }, pointer: e.pointerId };
    line.current?.setAttribute("d", toPath(live.current.stroke.p));
    setMessage("");
  };
  const move = (e: React.PointerEvent) => {
    const l = live.current;
    if (!l || e.pointerId !== l.pointer || l.stroke.p.length >= 3000) return;
    const [x, y] = at(e);
    const p = l.stroke.p;
    if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 3) return;
    p.push(x, y);
    line.current?.setAttribute("d", toPath(p));
  };
  const up = (e: React.PointerEvent) => {
    const l = live.current;
    if (!l || e.pointerId !== l.pointer) return;
    live.current = null;
    line.current?.setAttribute("d", "");
    setStrokes((s) => [...s, l.stroke]);
  };

  const save = () => {
    const paths = strokes.map((s) => `<path d="${toPath(s.p)}" stroke="${INKS[s.c]}" stroke-width="${WIDTHS[s.w]}"/>`).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="1200" height="900"><rect width="${W}" height="${H}" fill="#fffdf8"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "my-panel.svg" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!strokes.length) return setMessage("Draw something first, or add a stamp.");
    const website = String(new FormData(e.currentTarget).get("website") ?? "");
    setState("sending");
    setMessage("");
    try {
      const res = await fetch("/api/wall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, strokes, website }),
      });
      if (res.ok) {
        setState("sent");
        count("wall-post");
        sfx("send");
        return;
      }
      const j = (await res.json().catch(() => null)) as { message?: string } | null;
      setMessage(j?.message ?? "It couldn't be sent. Your drawing is still here, so try again.");
    } catch {
      setMessage("You seem to be offline. Your drawing is still here, so try again.");
    }
    setState("draw");
  };

  if (state === "sent")
    return (
      <div className="manga-sheet md:grid-cols-2">
        <div className="manga-cell">
          <Drawing strokes={strokes} label="The panel you drew" />
        </div>
        <div role="status" className="manga-cell flex flex-col items-start justify-center gap-5 !bg-flood p-6 text-flood-ink sm:p-10">
          <p className="display text-5xl">Got it.</p>
          <p className="max-w-sm leading-relaxed">I look at every panel before it goes up, so give it a day or two.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-ghost" onClick={save}>
              <Download aria-hidden className="size-4" /> Keep a copy
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setStrokes([]);
                setState("draw");
              }}
            >
              Draw another
            </button>
          </div>
        </div>
      </div>
    );

  const tool = "press grid min-h-11 place-items-center rounded-md border-2 border-frame px-3 text-sm font-semibold";
  return (
    <form onSubmit={send} className="manga-sheet lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="manga-cell relative min-w-0">
        <svg
          ref={pad}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={
            strokes.length
              ? `Your panel, ${strokes.length} ${strokes.length === 1 ? "line" : "lines"} so far`
              : "Your empty panel. Draw with a pointer, or use the stamp buttons."
          }
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          className="block h-auto w-full cursor-crosshair touch-none select-none bg-[#fffdf8]"
        >
          {strokes.map((s, i) => (
            <path key={i} d={toPath(s.p)} fill="none" stroke={INKS[s.c]} strokeWidth={WIDTHS[s.w]} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          <path ref={line} fill="none" stroke={INKS[ink]} strokeWidth={WIDTHS[nib]} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {!strokes.length && (
          <p aria-hidden className="pointer-events-none absolute inset-x-0 bottom-5 text-center font-serif text-xl italic text-[#5b5e63]">
            Draw here
          </p>
        )}
      </div>
      <div className="manga-cell flex min-w-0 flex-col gap-6 p-5 sm:p-7">
        <fieldset>
          <legend className="font-semibold">Ink</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {INKS.map((c, i) => (
              <button
                key={c}
                type="button"
                aria-pressed={ink === i}
                onClick={() => setInk(i)}
                className={cn(tool, "size-11 p-0", ink === i && "outline outline-2 outline-offset-2 outline-accent")}
              >
                <span className="sr-only">{INK_NAMES[i]}</span>
                <span aria-hidden className="size-6 rounded-full border-2 border-frame" style={{ background: c }} />
              </button>
            ))}
            <span aria-hidden className="mx-1 w-0.5 bg-line" />
            {WIDTHS.map((w, i) => (
              <button
                key={w}
                type="button"
                aria-pressed={nib === i}
                onClick={() => setNib(i)}
                className={cn(tool, "size-11 p-0", nib === i && "outline outline-2 outline-offset-2 outline-accent")}
              >
                <span className="sr-only">{NIB_NAMES[i]} nib</span>
                <span aria-hidden className="w-6 rounded-full bg-ink" style={{ height: w }} />
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-semibold">Stamps</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {STAMPS.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={full}
                className={cn(tool, "hover:bg-panel disabled:opacity-50")}
                onClick={() => {
                  const [x, y] = SPOTS[spot.current++ % SPOTS.length];
                  setStrokes((all) => [...all, ...s.make(x, y)].slice(0, MAX_STROKES));
                  setMessage("");
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-x-5 text-sm font-semibold">
          <button
            type="button"
            disabled={!strokes.length}
            onClick={() => setStrokes((s) => s.slice(0, -1))}
            className="inline-flex min-h-11 items-center gap-1.5 hover:text-accent disabled:opacity-50"
          >
            <Undo2 aria-hidden className="size-4" /> Undo
          </button>
          <button
            type="button"
            disabled={!strokes.length}
            onClick={() => setStrokes([])}
            className="inline-flex min-h-11 items-center gap-1.5 hover:text-accent disabled:opacity-50"
          >
            <Eraser aria-hidden className="size-4" /> Start over
          </button>
          <button
            type="button"
            disabled={!strokes.length}
            onClick={save}
            className="inline-flex min-h-11 items-center gap-1.5 hover:text-accent disabled:opacity-50"
          >
            <Download aria-hidden className="size-4" /> Save
          </button>
        </div>
        <div className="mt-auto space-y-3">
          {open ? (
            <>
              <label htmlFor={`${id}-name`} className="block font-semibold">
                Sign it <span className="font-normal text-ink-2">(optional, shown with it)</span>
              </label>
              <input
                id={`${id}-name`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={NAME_MAX}
                autoComplete="nickname"
                className="field"
              />
              <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />
              <button type="submit" disabled={state === "sending"} className="btn-primary w-full justify-center disabled:opacity-60">
                {state === "sending" ? "Sending…" : "Put it on the wall"}
              </button>
              <p className="text-sm text-ink-2">I look at each one first.</p>
            </>
          ) : (
            <p className="leading-relaxed text-ink-2">The wall opens soon. Until then, draw all you like and save it for yourself.</p>
          )}
          {full && <p className="text-sm font-medium">That&apos;s as many lines as a panel can hold.</p>}
          <p role="alert" className="text-sm font-medium text-accent empty:hidden">
            {message}
          </p>
        </div>
      </div>
    </form>
  );
}
