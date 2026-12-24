"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Circle, Download, Eraser, Lightbulb, Minus, PenLine, Redo2, RotateCcw, Square, Undo2 } from "lucide-react";
import { count } from "@/lib/count";
import {
  BACKDROPS,
  box,
  circle,
  EFFECTS,
  FINISHES,
  H,
  INKS,
  LINES,
  MAX_NUMBERS,
  MAX_STROKES,
  NAME_MAX,
  NIBS,
  PAPERS,
  PLAIN,
  PROMPTS,
  STAMPS,
  W,
  type Art,
  type Look,
  type Stroke,
} from "@/lib/wall";
import { markup, over, stampParts, strokeParts, toSvg, under } from "@/lib/wall-art";
import { sfx } from "@/lib/sfx";
import { cn } from "@/lib/utils";
import { Choices, Tabs, Tile } from "./Choices";
import Drawing, { Parts } from "./Drawing";

const TOOLS = [
  ["Freehand", PenLine],
  ["Straight line", Minus],
  ["Box", Square],
  ["Circle", Circle],
  ["Eraser", Eraser],
] as const;
const ERASER = 4;
const TABS = ["Pen", "Background", "Stamp"] as const;
const namesOf = (list: readonly (readonly [string, ...unknown[]])[]) => list.map(([name]) => name);
const INK_NAMES = namesOf(INKS);
const NIB_NAMES = namesOf(NIBS);
const PAPER_NAMES = namesOf(PAPERS);
const STAMP_NAMES = STAMPS.map((s) => s.name);
const EMPTY: Art = { strokes: [], look: PLAIN };
const clampTo = (n: number, hi: number) => Math.max(0, Math.min(hi, Math.round(n)));

/** How far a point is from a line that was drawn. */
function distance(x: number, y: number, p: number[]) {
  let best = Math.hypot(x - p[0], y - p[1]);
  for (let i = 2; i < p.length; i += 2) {
    const [ax, ay, bx, by] = [p[i - 2], p[i - 1], p[i], p[i + 1]];
    const l = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0;
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
  }
  return best;
}

/** One panel to draw in, the tools beside it, and a button that hands it to Sahil. */
export default function DrawPad({ open }: { open: boolean }) {
  const id = useId();
  const [art, setArt] = useState<Art>(EMPTY);
  const [past, setPast] = useState<Art[]>([]);
  const [next, setNext] = useState<Art[]>([]);
  const [tab, setTab] = useState(0);
  const [tool, setTool] = useState(0);
  const [ink, setInk] = useState(0);
  const [nib, setNib] = useState(1);
  const [line, setLine] = useState(0);
  const [effect, setEffect] = useState(0);
  const [filled, setFilled] = useState(false);
  const [name, setName] = useState("");
  const [state, setState] = useState<"draw" | "sending" | "sent">("draw");
  const [message, setMessage] = useState("");
  const [idea, setIdea] = useState(0);
  const pad = useRef<SVGSVGElement>(null);
  const preview = useRef<SVGGElement>(null);
  const live = useRef<{ stroke: Stroke; from: number[]; pointer: number } | null>(null);
  const rubbed = useRef<Set<number>>(new Set());

  const { strokes, look } = art;
  const used = strokes.reduce((n, s) => n + s.p.length, 0);
  const full = strokes.length >= MAX_STROKES || used >= MAX_NUMBERS - 400;
  const blank = !strokes.length && !look.stamp;

  /** Every change goes through here, so every change can be undone. */
  const change = (to: Art) => {
    setPast((all) => [...all, art].slice(-120));
    setNext([]);
    setArt(to);
    setMessage("");
  };
  const undo = () => {
    if (!past.length || live.current) return;
    setNext((all) => [art, ...all]);
    setArt(past[past.length - 1]);
    setPast((all) => all.slice(0, -1));
  };
  const redo = () => {
    if (!next.length || live.current) return;
    setPast((all) => [...all, art]);
    setArt(next[0]);
    setNext((all) => all.slice(1));
  };
  // Ctrl+Z works whenever the pad is on screen, wherever the focus went, but not while typing
  const steps = useRef({ undo, redo });
  steps.current = { undo, redo };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!(e.ctrlKey || e.metaKey) || (k !== "z" && k !== "y")) return;
      if ((e.target as Element).closest?.("input, textarea, [contenteditable], [role=dialog], dialog")) return;
      const r = pad.current?.getBoundingClientRect();
      if (!r || r.bottom < 0 || r.top > innerHeight) return;
      e.preventDefault();
      if (k === "y" || e.shiftKey) steps.current.redo();
      else steps.current.undo();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  const dress = (more: Partial<Look>) => {
    const to = { ...look, ...more };
    // black ink on dark paper can't be seen, nor white on light, so the pen follows the paper
    if (more.paper !== undefined && PAPERS[to.paper][2] !== PAPERS[look.paper][2] && (ink === 0 || ink === 2)) setInk(PAPERS[to.paper][2] ? 2 : 0);
    change({ strokes, look: to });
  };

  const at = (e: React.PointerEvent) => {
    const r = pad.current!.getBoundingClientRect();
    return [clampTo(((e.clientX - r.left) / r.width) * W, W), clampTo(((e.clientY - r.top) / r.height) * H, H)];
  };
  // the line being drawn is painted straight onto the page; React hears about it when the pen lifts
  const paint = (s?: Stroke) => {
    if (preview.current) preview.current.innerHTML = s ? markup([strokeParts(s, -1)]) : "";
  };
  const rub = ([x, y]: number[]) =>
    strokes.forEach((s, i) => {
      if (rubbed.current.has(i) || distance(x, y, s.p) > NIBS[s.w][1] / 2 + 7) return;
      rubbed.current.add(i);
      pad.current?.querySelector(`[data-stroke="${i}"]`)?.setAttribute("opacity", "0.15");
    });
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0 || live.current || state === "sending" || (full && tool !== ERASER)) return;
    e.preventDefault();
    pad.current!.setPointerCapture(e.pointerId);
    const from = at(e);
    const stroke: Stroke = { c: ink, w: nib, ...(line ? { s: line } : {}), ...(effect ? { e: effect } : {}), ...(filled && tool !== 1 ? { f: 1 as const } : {}), p: from };
    live.current = { stroke, from, pointer: e.pointerId };
    setMessage("");
    if (tool === ERASER) rub(from);
    else paint(stroke);
  };
  const move = (e: React.PointerEvent) => {
    const l = live.current;
    if (!l || e.pointerId !== l.pointer) return;
    const [x, y] = at(e);
    if (tool === ERASER) return rub([x, y]);
    const [x0, y0] = l.from;
    if (tool === 1) l.stroke.p = [x0, y0, x, y];
    else if (tool === 2) l.stroke.p = box(x0, y0, x, y);
    else if (tool === 3) l.stroke.p = circle(x0, y0, x, y);
    else {
      const p = l.stroke.p;
      if (p.length >= 3000 || Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 3) return;
      l.stroke.p = [...p, x, y];
    }
    paint(l.stroke);
  };
  const up = (e: React.PointerEvent) => {
    const l = live.current;
    if (!l || e.pointerId !== l.pointer) return;
    live.current = null;
    paint();
    if (tool === ERASER) {
      const gone = rubbed.current;
      rubbed.current = new Set();
      pad.current?.querySelectorAll("[data-stroke][opacity]").forEach((g) => g.removeAttribute("opacity"));
      if (gone.size) change({ strokes: strokes.filter((_, i) => !gone.has(i)), look });
      return;
    }
    // a tap with a shape tool isn't a shape
    if (tool > 0 && l.stroke.p.length < 4) return;
    change({ strokes: [...strokes, l.stroke], look });
  };

  // a PNG, because that is what chats and feeds take
  const save = () => {
    const sorry = () => setMessage("This browser couldn't make the picture.");
    const url = URL.createObjectURL(new Blob([toSvg(art, W * 4)], { type: "image/svg+xml" }));
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(url);
      sorry();
    };
    img.onload = () => {
      const canvas = Object.assign(document.createElement("canvas"), { width: W * 4, height: H * 4 });
      canvas.getContext("2d")?.drawImage(img, 0, 0, W * 4, H * 4);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) return sorry();
        const file = URL.createObjectURL(blob);
        Object.assign(document.createElement("a"), { href: file, download: "my-panel.png" }).click();
        setTimeout(() => URL.revokeObjectURL(file), 1000);
      }, "image/png");
    };
    img.src = url;
  };

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (blank) return setMessage("Draw something first, or add a stamp.");
    const website = String(new FormData(e.currentTarget).get("website") ?? "");
    setState("sending");
    setMessage("");
    try {
      const res = await fetch("/api/wall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, strokes, look, website }),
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

  const below = useMemo(() => under(look), [look]);
  const drawn = useMemo(() => strokes.map(strokeParts), [strokes]);
  const above = useMemo(() => over(look), [look]);

  if (state === "sent")
    return (
      <div className="manga-sheet md:grid-cols-2">
        <div className="manga-cell">
          <Drawing art={art} label="The panel you drew" />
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
                setArt(EMPTY);
                setPast([]);
                setNext([]);
                setState("draw");
              }}
            >
              Draw another
            </button>
          </div>
        </div>
      </div>
    );

  // a sample of the pen as it is set, for the tiles that change it
  const sample = (more: Partial<Stroke>) => strokeParts({ c: ink, w: nib, s: line, e: effect, p: [12, 26, 26, 12, 38, 24, 52, 14], ...more }, 0);
  const paperTile = under({ ...PLAIN, paper: look.paper });
  const barButton = "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold hover:text-accent disabled:pointer-events-none disabled:opacity-45";
  return (
    <form
      onSubmit={send}
      className="manga-sheet lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
    >
      <div className="manga-cell flex min-w-0 flex-col">
        <div className="relative border-b-[3px] border-frame">
          <svg
            ref={pad}
            viewBox={`0 0 ${W} ${H}`}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            role="img"
            aria-label={
              blank
                ? "Your empty panel. Draw with a pointer, or pick a stamp."
                : `Your panel: ${strokes.length} ${strokes.length === 1 ? "line" : "lines"}, ${look.stamp ? `the ${STAMP_NAMES[look.stamp]} stamp` : "no stamp"}, ${PAPER_NAMES[look.paper]} paper`
            }
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            className={cn("block h-auto w-full touch-none select-none", tool === ERASER ? "cursor-cell" : "cursor-crosshair")}
          >
            <Parts list={below} />
            <Parts list={drawn} />
            <g ref={preview} />
            <g pointerEvents="none">
              <Parts list={above} />
            </g>
          </svg>
          {blank && (
            <p
              aria-hidden
              className="pointer-events-none absolute bottom-5 left-1/2 w-max max-w-[88%] -translate-x-1/2 bg-[#fffdf8] px-3 py-1 text-center font-serif text-xl italic text-[#5b5e63]"
            >
              Draw here
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 px-4 py-1.5 sm:px-5">
          <button type="button" disabled={!past.length} onClick={undo} className={barButton}>
            <Undo2 aria-hidden className="size-4" /> Undo
          </button>
          <button type="button" disabled={!next.length} onClick={redo} className={barButton}>
            <Redo2 aria-hidden className="size-4" /> Redo
          </button>
          <button type="button" disabled={blank && look === PLAIN} onClick={() => change(EMPTY)} className={barButton}>
            <RotateCcw aria-hidden className="size-4" /> Start over
          </button>
          <button type="button" disabled={blank} onClick={save} className={barButton}>
            <Download aria-hidden className="size-4" /> Save
          </button>
        </div>
        <div className="screentone flex flex-1 flex-wrap items-center gap-x-6 gap-y-2 border-t-[3px] border-frame bg-panel px-4 py-3 sm:px-5">
          <p role="status" className="min-w-0 flex-1 basis-60 font-serif text-xl italic leading-snug">
            Draw {PROMPTS[idea]}.
          </p>
          <button type="button" onClick={() => setIdea((i) => (i + 1) % PROMPTS.length)} className={barButton}>
            <Lightbulb aria-hidden className="size-4" /> Another idea
          </button>
        </div>
      </div>
      <div className="manga-cell flex min-w-0 flex-col">
        <Tabs id={id} names={TABS} value={tab} onPick={setTab} />
        <div id={`${id}-tools`} role="tabpanel" aria-labelledby={`${id}-tab-${tab}`} className="space-y-5 p-5 lg:min-h-[25.5rem]">
          {tab === 0 && (
            <>
              <Choices
                title="Tool"
                names={namesOf(TOOLS)}
                value={tool}
                onPick={setTool}
                view={(i) => {
                  const Icon = TOOLS[i][1];
                  return <Icon aria-hidden className="size-5" />;
                }}
              />
              <Choices title="Colour" names={INK_NAMES} value={ink} disabled={tool === ERASER} onPick={setInk} view={(i) => <span aria-hidden className="size-full" style={{ background: INKS[i][1] }} />} />
              <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                <Choices
                  title="Nib"
                  names={NIB_NAMES}
                  value={nib}
                  disabled={tool === ERASER}
                  onPick={setNib}
                  view={(i) => <span aria-hidden className="w-5 rounded-full bg-current" style={{ height: NIBS[i][1] }} />}
                />
                <Choices title="Line" names={LINES} value={line} disabled={tool === ERASER} onPick={setLine} view={(i) => <Tile box="0 0 64 40" parts={[sample({ c: 0, w: 1, s: i, e: 0, p: [10, 20, 54, 20] })]} />} />
                <Choices title="Effect" names={EFFECTS} value={effect} disabled={tool === ERASER} onPick={setEffect} view={(i) => <Tile box="0 0 64 40" parts={[sample({ c: 1, w: 1, s: 0, e: i })]} />} />
                <Choices
                  title="Inside"
                  names={["Empty", "Filled"]}
                  value={filled ? 1 : 0}
                  disabled={tool === ERASER || tool === 1}
                  onPick={(i) => setFilled(i === 1)}
                  view={(i) => <Tile box="0 0 64 40" parts={[strokeParts({ c: 1, w: 0, ...(i ? { f: 1 as const } : {}), p: circle(20, 8, 44, 32) }, 0)]} />}
                />
              </div>
            </>
          )}
          {tab === 1 && (
            <>
              <Choices title="Paper" names={PAPER_NAMES} value={look.paper} onPick={(paper) => dress({ paper })} view={(i) => <span aria-hidden className="size-full" style={{ background: PAPERS[i][1] }} />} />
              <Choices wide title="Backdrop" names={BACKDROPS} value={look.back} onPick={(back) => dress({ back })} view={(i) => <Tile box={`0 0 ${W} ${H}`} parts={under({ ...PLAIN, paper: look.paper, back: i })} />} />
              <Choices
                wide
                title="On top"
                names={FINISHES}
                value={look.finish}
                onPick={(f) => dress({ finish: f })}
                view={(i) => <Tile box={`0 0 ${W} ${H}`} parts={[...paperTile, ...over({ ...PLAIN, paper: look.paper, finish: i })]} />}
              />
            </>
          )}
          {tab === 2 && (
            <>
              <Choices
                wide
                title="Stamp"
                names={STAMP_NAMES}
                value={look.stamp}
                // pressing the stamp that is on takes it off again
                onPick={(i) => dress({ stamp: i === look.stamp ? 0 : i })}
                view={(i) => (i ? <Tile box="-72 -58 144 116" parts={stampParts(i, [0, 0])} /> : <span className="text-xs font-semibold">None</span>)}
              />
              <p className="text-sm leading-relaxed text-ink-2">One stamp a panel. It always goes in the top right corner, over whatever is drawn there.</p>
            </>
          )}
        </div>
        <div className="mt-auto space-y-3 border-t-[3px] border-frame p-5">
          {open ? (
            <>
              <label htmlFor={`${id}-name`} className="block font-semibold">
                Sign it <span className="font-normal text-ink-2">(optional, shown with it)</span>
              </label>
              <input id={`${id}-name`} value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="nickname" className="field" />
              <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />
              <button type="submit" disabled={state === "sending"} className="btn-primary w-full justify-center disabled:opacity-60">
                {state === "sending" ? "Sending…" : "Put it on the wall"}
              </button>
              <p className="text-sm text-ink-2">
                I look at each one first. Once it&apos;s up, anyone can see it.{" "}
                <a href="/terms#wall" target="_blank" className="underline underline-offset-4 hover:text-accent">
                  The rules<span className="sr-only"> (opens in a new tab)</span>
                </a>{" "}
                and{" "}
                <a href="/privacy#wall" target="_blank" className="underline underline-offset-4 hover:text-accent">
                  what&apos;s kept<span className="sr-only"> (opens in a new tab)</span>
                </a>
                .
              </p>
            </>
          ) : (
            <p className="leading-relaxed text-ink-2">The wall opens soon. Until then, draw all you like and save it for yourself.</p>
          )}
          {full && <p className="text-sm font-medium">That&apos;s as many lines as a panel can hold. The eraser makes room.</p>}
          <p role="alert" className="text-sm font-medium text-accent empty:hidden">
            {message}
          </p>
        </div>
      </div>
    </form>
  );
}
