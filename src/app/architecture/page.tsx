import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { SITE_URL } from "@/lib/seo";
import { metadataFor } from "@/lib/seo-pages";

// This address only redirects to the home page's architecture section. Link previews that don't
// follow the redirect still get a title, description and share card of their own; search engines
// are pointed at the home page.
// noindex: it is only a redirect, and its content lives on the home page (the canonical).
export const metadata: Metadata = metadataFor("architecture", { canonical: `${SITE_URL}/`, noindex: true });

export default function ArchitecturePage() {
  permanentRedirect("/#architecture");
}
