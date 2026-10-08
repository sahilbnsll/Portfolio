import type { CSSProperties } from "react";

interface CharacterRevealProps {
  text: string;
  className?: string;
  /** Seconds before the first letter starts. */
  delay?: number;
}

/** Seconds between consecutive letters. */
const STEP = 0.05;

/**
 * Letter-by-letter reveal for the hero greeting, in pure CSS (`.char-in` in globals.css):
 * it plays from the server-rendered HTML, before any JavaScript loads, and needs no client
 * component. Each letter rises 0.4em with a slight overshoot, 50 ms after the previous one.
 *
 * The full string is in the DOM once (sr-only) for assistive technology and crawlers; the
 * letters are `aria-hidden` and drawn from a pseudo-element, so they never become duplicate
 * text. Under reduced motion the letters are simply shown.
 */
export default function CharacterReveal({ text, className = "", delay = 0 }: CharacterRevealProps) {
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split("").map((char, index) => (
          <span
            key={index}
            data-char={char === " " ? " " : char}
            className="char-in inline-block before:content-[attr(data-char)]"
            style={{ animationDelay: `${delay + index * STEP}s` } as CSSProperties}
          />
        ))}
      </span>
    </span>
  );
}
