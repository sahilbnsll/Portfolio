import { Fragment } from "react";
import { metricParts } from "@/lib/experience";

/** A line with its figures ("40%", "$40K+", "20+") inked in the accent, so a skim finds them. */
export default function Figures({ text }: { text: string }) {
  return (
    <>
      {metricParts(text).map((p, i) =>
        p.metric ? (
          <strong key={i} className="ch-figure">
            {p.text}
          </strong>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </>
  );
}
