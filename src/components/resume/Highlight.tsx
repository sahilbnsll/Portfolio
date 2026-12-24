import { termsFor } from "@/lib/resume-terms";

/** The words that made a line match, inked with a highlighter stroke. */
export default function Highlight({ text, filters }: { text: string; filters: string[] }) {
  const terms = filters.flatMap(termsFor).filter((t) => t.length > 1);
  if (!terms.length) return <>{text}</>;
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${[...terms].sort((a, b) => b.length - a.length).map(esc).join("|")})`, "ig");
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 ? (
          <mark key={i} className="rounded-sm bg-transparent px-0.5 font-semibold text-ink shadow-[inset_0_-0.5em_0_rgb(var(--accent)/0.4)]">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}
