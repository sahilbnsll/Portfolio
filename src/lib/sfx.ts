/**
 * Sound and sound-effect lettering, the way a manga page "sounds".
 *
 * Every sound is synthesised with the Web Audio API on first use: no files to download, nothing
 * that can block a page, and each one is a few milliseconds of work. They only ever play in answer
 * to something the reader did (a click, a key, a page turn), never on their own.
 *
 * Sound is on by default at a low volume and can be muted from the header; the choice is kept in
 * localStorage ("sfx" = "off" | "on"). The lettering ("KA-CHAK!") is visual and shows even when
 * muted, except for readers who prefer reduced motion.
 */

export type Sfx = "key" | "copy" | "send" | "download" | "flip" | "pop";

const KEY = "sfx";
const EVENT = "sfx-change";
const VOLUME = 0.32;

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSound(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // private mode: the choice lasts until reload
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: on }));
  if (on) play("pop");
}

export function onSoundChange(fn: (on: boolean) => void): () => void {
  const h = (e: Event) => fn((e as CustomEvent<boolean>).detail);
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
}

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  } catch {
    return null;
  }
}

/** A burst of filtered noise: the paper, the air and the clicks are all made from this. */
function hiss(
  a: AudioContext,
  out: AudioNode,
  at: number,
  dur: number,
  type: BiquadFilterType,
  f0: number,
  f1: number,
  gain: number,
  q = 1,
  attack = 0.003,
) {
  const src = a.createBufferSource();
  src.buffer = noise;
  const f = a.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, at);
  f.frequency.exponentialRampToValueAtTime(f1, at + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f).connect(g).connect(out);
  src.start(at, Math.random() * 0.5, dur + 0.02);
}

function tone(a: AudioContext, out: AudioNode, at: number, dur: number, type: OscillatorType, f0: number, f1: number, gain: number) {
  const o = a.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, at);
  o.frequency.exponentialRampToValueAtTime(f1, at + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + dur + 0.02);
}

let lastKey = 0;

export function play(kind: Sfx): void {
  if (!soundOn()) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.005;
  const out = a.createGain();
  out.gain.value = VOLUME;
  out.connect(a.destination);

  switch (kind) {
    case "key": {
      // a typewriter key: the type bar's snap, then the platen's knock; never more than ~25 a second
      const now = performance.now();
      if (now - lastKey < 40) return;
      lastKey = now;
      const v = 0.85 + Math.random() * 0.3;
      hiss(a, out, t, 0.018, "highpass", 3200 * v, 2400 * v, 0.55);
      tone(a, out, t + 0.004, 0.03, "triangle", 210 * v, 120, 0.35);
      break;
    }
    case "copy": {
      // KA-CHAK: a stapler's two clicks
      hiss(a, out, t, 0.025, "bandpass", 2600, 1800, 0.7, 2);
      hiss(a, out, t + 0.075, 0.04, "bandpass", 1500, 900, 0.9, 2);
      tone(a, out, t + 0.075, 0.06, "triangle", 180, 90, 0.4);
      break;
    }
    case "send": {
      // SHWOOM: air rushing past a paper plane
      hiss(a, out, t, 0.55, "bandpass", 300, 3600, 0.9, 0.8, 0.18);
      tone(a, out, t + 0.05, 0.45, "sine", 220, 660, 0.08);
      break;
    }
    case "download": {
      // THUNK: a heavy file landing in a tray
      tone(a, out, t, 0.22, "sine", 150, 48, 0.9);
      hiss(a, out, t, 0.06, "lowpass", 1400, 300, 0.5);
      break;
    }
    case "flip": {
      // a page turning: a rising rustle with a soft flutter, then the page settling
      for (let i = 0; i < 4; i++) {
        hiss(a, out, t + i * 0.045, 0.09, "bandpass", 1400 + i * 500, 3800 + i * 300, 0.25 + i * 0.08, 0.9, 0.02);
      }
      hiss(a, out, t + 0.2, 0.16, "lowpass", 2400, 500, 0.35, 0.7, 0.01);
      break;
    }
    case "pop": {
      // a speech bubble opening
      tone(a, out, t, 0.09, "sine", 520, 980, 0.35);
      break;
    }
  }
}

const WORDS: Partial<Record<Sfx, string>> = {
  copy: "KA-CHAK!",
  send: "SHWOOM!",
  download: "THUNK!",
};

/**
 * Inked sound-effect lettering that bursts from where the action happened and fades out. Decorative
 * (aria-hidden): the action's own status message is what assistive technology hears.
 */
export function letter(kind: Sfx, from?: Element | { x: number; y: number } | null): void {
  const word = WORDS[kind];
  if (!word || typeof document === "undefined") return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let x = innerWidth / 2;
  let y = innerHeight / 2;
  if (from && "getBoundingClientRect" in from) {
    const r = from.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top;
  } else if (from) {
    ({ x, y } = from);
  }
  const el = document.createElement("span");
  el.setAttribute("aria-hidden", "true");
  el.className = "sfx sfx-burst";
  el.textContent = word;
  // keep the word on screen near the edges
  el.style.left = `${Math.min(innerWidth - 90, Math.max(90, x))}px`;
  el.style.top = `${Math.max(60, y)}px`;
  el.style.setProperty("--tilt", `${Math.random() * 14 - 10}deg`);
  document.body.appendChild(el);
  el.addEventListener("animationend", () => el.remove(), { once: true });
  window.setTimeout(() => el.remove(), 1200);
}

/** The sound and the lettering together. */
export function sfx(kind: Sfx, from?: Element | { x: number; y: number } | null): void {
  play(kind);
  letter(kind, from);
}
