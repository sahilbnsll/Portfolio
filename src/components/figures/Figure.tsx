/** The frame every working figure in an essay sits in. */
export default function Figure({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <figure className="not-prose my-10 border-[3px] border-frame bg-paper shadow-[6px_6px_0_rgb(var(--shade))]" aria-label={title}>
      <p className="border-b-2 border-frame bg-panel px-5 py-3 font-semibold sm:px-7">{title}</p>
      <div className="p-5 sm:p-7">{children}</div>
      <figcaption className="px-5 pb-5 text-sm leading-relaxed text-ink-2 sm:px-7">{note}</figcaption>
    </figure>
  );
}
