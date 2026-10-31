import type { Metadata } from "next";
import { metadataFor } from "@/lib/seo-pages";

// Same as the page's own metadata (src/lib/seo-pages.ts), so both always agree.
export const metadata: Metadata = metadataFor("blog");

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
