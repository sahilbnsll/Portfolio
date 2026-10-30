import type { Metadata } from "next";
import InteractiveResume from "@/components/InteractiveResume";
import { SITE_URL, X_HANDLE } from "@/lib/seo";

const title = "Interactive Resume";
const description =
  "Filter-enabled interactive resume highlighting DevOps, cloud infrastructure, and automation experience.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/resume` },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/resume`,
  },
  twitter: {
    site: X_HANDLE,
    creator: X_HANDLE,
    card: "summary_large_image",
    title,
    description,
  },
};

export default function ResumePage() {
  return (
    <div className="pb-16 pt-8">
      <header className="mb-8">
        <div className="mb-2 font-mono text-micro tracking-widest text-muted-foreground">
          $ cat ~/resume.yaml | grep -i &quot;impact&quot;
        </div>
        <h1 className="font-serif text-2xl font-bold sm:text-3xl">
          Interactive Resume
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Click a technology to highlight matching experience across all roles.
        </p>
      </header>

      <InteractiveResume />
    </div>
  );
}
