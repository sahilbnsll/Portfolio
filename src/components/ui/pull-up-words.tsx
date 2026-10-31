import { Fragment } from "react";

/**
 * Words that rise out of their line one after another as they scroll into view (adapted from the
 * rows project's PullUpWords). Server-renderable: the motion comes from MotionEngine and
 * src/app/motion.css. The words stay ordinary text with ordinary spaces between them, so the
 * heading reads and copies as one sentence; without JavaScript or with reduced motion they are
 * simply there.
 */
export function PullUpWords({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <span data-animate="words" className={className}>
      {words.map((word, i) => (
        <Fragment key={i}>
          <span className="pull-word">
            <span>{word}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </span>
  );
}
