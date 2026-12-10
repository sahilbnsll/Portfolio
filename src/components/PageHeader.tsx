import type { ReactNode } from "react";

/**
 * The top of every inner page, drawn as the title page of a manga chapter: one sheet with inked
 * gutters, a large panel for the chapter's title and lead, and a side panel beside it. The side
 * panel is the page's own art when it has some (a photo, say); otherwise speed lines, the chapter's
 * numeral and a speech bubble with one line in my voice.
 */
const INK_IN = `try{var h=document.documentElement,k="ink:"+location.pathname;if(!sessionStorage.getItem(k)&&!matchMedia("(prefers-reduced-motion: reduce)").matches){h.classList.add("ink-in");sessionStorage.setItem(k,"1");setTimeout(function(){h.classList.remove("ink-in")},1700)}else sessionStorage.setItem(k,"1")}catch(e){}`;

export default function PageHeader({
  eyebrow,
  chapter,
  title,
  lead,
  bubble,
  art,
  children,
}: {
  eyebrow: string;
  /** The chapter numeral, in Roman figures ("III"). */
  chapter?: string;
  title: ReactNode;
  lead?: ReactNode;
  /** A line for the side panel's speech bubble. */
  bubble?: string;
  /** The side panel's own art, in place of the numeral and bubble. */
  art?: ReactNode;
  children?: ReactNode;
}) {
  const side = art ?? (chapter || bubble ? <ChapterArt chapter={chapter} bubble={bubble} /> : null);
  return (
    <header data-chapter={chapter} className="container-page pb-12 pt-24 sm:pt-28">
      <div className={side ? "manga-sheet md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.42fr)]" : "manga-sheet"}>
        <div className="manga-cell isolate px-5 pb-8 pt-6 sm:px-10 sm:pb-12 sm:pt-9">
          <span aria-hidden className="screentone-fade absolute inset-y-0 right-0 -z-10 w-full md:w-2/3" />
          <p className="comic-caption mb-6">{chapter ? `Vol. ${chapter} · ${eyebrow}` : eyebrow}</p>
          <h1 className="display max-w-4xl text-[clamp(2.4rem,6.4vw,5.25rem)]">{title}</h1>
          {lead && <div className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-2">{lead}</div>}
          {children}
        </div>
        {side && <div className="manga-cell">{side}</div>}
      </div>
      {/* The first time a page is opened in a visit, its panels are inked in one by one (html.ink-in,
          set before paint and cleared when they are done). Later visits, and pages reached by a page
          turn, open finished. */}
      <script dangerouslySetInnerHTML={{ __html: INK_IN }} />
    </header>
  );
}

function ChapterArt({ chapter, bubble }: { chapter?: string; bubble?: string }) {
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-6 px-6 pb-8 pt-5 md:p-6">
      {/* the lines are masked to fade toward the centre, so they get their own layer */}
      <span aria-hidden className="speed-lines absolute inset-0" />
      {chapter && (
        <span
          aria-hidden
          className="display relative hidden select-none md:block text-[clamp(5rem,12vw,9.5rem)] italic leading-none text-transparent [-webkit-text-stroke:2px_rgb(var(--ink))]"
        >
          {chapter}
        </span>
      )}
      {bubble && <p className="speech relative max-w-[16rem] text-center text-sm font-medium leading-snug text-ink">{bubble}</p>}
    </div>
  );
}
