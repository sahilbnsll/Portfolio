import Link from "next/link";
import { ArrowRight, PenLine } from "lucide-react";
import Image from "@/components/ui/image";
import { newestPanels } from "@/lib/wall-data";
import { cn } from "@/lib/utils";

/**
 * The newest approved drawings from /wall, with a blank one left for the reader. Nothing at all
 * until a drawing is up. The drawings are lazy pictures: inlined, three of them could outweigh
 * the rest of the page.
 */
export default async function GuestPage() {
  const panels = await newestPanels(3, 21600);
  if (!panels.length) return null;
  return (
    <section id="guest-page" aria-labelledby="guest-title" className="border-t-2 border-frame py-24 sm:py-32">
      <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:items-center">
        <div>
          <p className="comic-caption">Guest page</p>
          <h2 id="guest-title" className="display mt-6 text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.95]">
            Drawn by people <span className="italic text-accent">passing through.</span>
          </h2>
          <Link href="/wall" className="btn-ghost mt-8">
            See the whole wall <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-4 sm:gap-6">
          {panels.map((p) => (
            <li key={p.id}>
              <Link href={`/wall/${p.id}`} aria-label={`Open the panel by ${p.name || "a visitor"}`} className="press block border-[3px] border-frame bg-paper shadow-[5px_5px_0_rgb(var(--shade))]">
                <Image unoptimized src={`/wall/${p.id}/art.svg`} alt="" width={400} height={300} className="block h-auto w-full" />
                <span className="block truncate border-t-[3px] border-frame px-3 py-2 text-sm font-semibold">{p.name || "No name"}</span>
              </Link>
            </li>
          ))}
          <li className={cn(panels.length === 2 && "col-span-2")}>
            <Link
              href="/wall"
              className="screentone flex h-full min-h-32 flex-col items-center justify-center gap-3 border-[3px] border-dashed border-frame bg-panel p-4 text-center font-serif text-xl italic leading-tight hover:text-accent sm:text-2xl"
            >
              <PenLine aria-hidden className="size-6" />
              Yours goes here
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
