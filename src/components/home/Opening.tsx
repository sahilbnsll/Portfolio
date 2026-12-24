import Image from "@/components/ui/image";
import Link from "next/link";
import { Download } from "lucide-react";
import BookCall from "@/components/contact/BookCall";
import PhotoDeck from "@/components/home/PhotoDeck";
import { LocationMap } from "@/components/ui/expand-map";

/** What I run today, with each tool's own mark. */
const STACK = [
  ["AWS", "Aws"],
  ["Terraform", "Terraform"],
  ["Kubernetes", "Kubernetes"],
  ["GitHub Actions", "GithubActions"],
  ["Prometheus", "Prometheus"],
] as const;

/**
 * The establishing shot, right after the cover: the city first (a map you can dive into, with the
 * time there), then the person in it, with a pile of snapshots to throw around.
 */
export default function Opening() {
  return (
    <section id="hello" aria-labelledby="hello-title" className="container-page pb-16 pt-12 sm:pb-20 sm:pt-16">
      <LocationMap wide />
      <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
        <div className="pt-10 sm:pt-12">
          <p className="narration w-fit">Meanwhile, in Gurugram…</p>
          <h2 id="hello-title" className="display mt-7 text-[clamp(3rem,7.5vw,6rem)] leading-[0.92]">
            Hi, <span className="italic text-accent">Sahil here.</span>
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed">
            I&apos;m a DevOps, cloud and infrastructure engineer from India. By day I build BNYPay&apos;s platform at BNY Finserv. The rest of
            the time I&apos;m at the gym, on the road somewhere, or trying a new café.
          </p>
          <h3 className="mt-8 font-mono text-xs text-ink-2">$ current-stack</h3>
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {STACK.map(([name, icon]) => (
              <li key={name} className="flex items-center gap-2 border-2 border-frame bg-paper py-1 pl-1 pr-2.5 text-sm font-semibold shadow-[2px_2px_0_rgb(var(--shade))]">
                <span className="grid size-7 place-items-center bg-[#fdfaf3]">
                  <Image src={`/icons/tools/${icon}.svg`} alt="" width={20} height={20} className="size-5 object-contain" />
                </span>
                {name}
              </li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href="/resume.pdf" download="Sahil_Bansal_Resume.pdf" className="btn-primary gap-2">
              <Download className="size-4" aria-hidden /> Download résumé
            </a>
            <BookCall />
            <Link href="/about" className="cta-link min-h-11">
              More about me
            </Link>
          </div>
        </div>
        <PhotoDeck className="z-10 mx-auto md:-mt-44 md:mr-6 lg:mr-14" />
      </div>
    </section>
  );
}
