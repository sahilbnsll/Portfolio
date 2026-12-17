"use client";

import { Fragment, useState } from "react";
import Figures from "@/components/home/Figures";

type Kit = { name: string; skills: { name: string; description?: string }[] };

/**
 * Chapter IV's index: every tool set in one run of type, the way a volume's index reads, with
 * each kind of work marked by a narration box. Point at a tool (or tap it) and the margin says
 * why it is on the list, in a speech bubble. One state change per pick; nothing moves on scroll.
 */
export default function ToolIndex({ kits }: { kits: Kit[] }) {
  const [pick, setPick] = useState<[number, number]>([0, 0]);
  const kit = kits[pick[0]];
  const tool = kit.skills[pick[1]];
  return (
    <div className="ch-index">
      <div className="ch-index-wall display">
        {kits.map((k, i) => (
          <span key={k.name} role="group" aria-label={k.name} className="ch-index-kit">
            {k.skills.map((s, j) => {
              const on = pick[0] === i && pick[1] === j;
              const button = (
                <button
                  type="button"
                  aria-pressed={on}
                  aria-controls="ch-index-why"
                  className="ch-index-tool"
                  onPointerEnter={(e) => e.pointerType === "mouse" && setPick([i, j])}
                  onFocus={() => setPick([i, j])}
                  onClick={() => setPick([i, j])}
                >
                  {s.name}
                </button>
              );
              const mark = j < k.skills.length - 1 ? "," : ".";
              return (
                <Fragment key={s.name}>
                  {j === 0 ? (
                    // the label never ends a line on its own: it holds on to the kit's first tool
                    <span className="ch-index-lead">
                      <span aria-hidden className="narration ch-index-label">
                        {k.name}
                      </span>
                      {button}
                      <span aria-hidden className="ch-index-mark">{mark}</span>
                    </span>
                  ) : (
                    // the comma stays with its word, never starting a line
                    <span className="ch-index-lead">
                      {button}
                      <span aria-hidden className="ch-index-mark">{mark}</span>
                    </span>
                  )}{" "}
                </Fragment>
              );
            })}
          </span>
        ))}
      </div>

      <aside id="ch-index-why" aria-live="polite" className="ch-index-note">
        <div key={tool.name} className="ch-index-card">
          <p className="narration ch-index-where">
            {kit.name} · {pick[1] + 1} of {kit.skills.length}
          </p>
          <p className="display ch-index-name">{tool.name}</p>
          {tool.description && (
            <p className="speech ch-index-why">
              <Figures text={tool.description} />
            </p>
          )}
        </div>
        <p aria-hidden className="ch-index-hint">
          <span className="ch-index-hint-mouse">Point at any tool to see why it&apos;s there.</span>
          <span className="ch-index-hint-touch">Tap any tool to see why it&apos;s there.</span>
        </p>
      </aside>
    </div>
  );
}
