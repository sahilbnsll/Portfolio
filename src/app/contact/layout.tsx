import type { Metadata } from "next";
import { SITE_URL, OG_IMAGE_PATH } from "@/lib/seo";

const title = "Contact";
const description =
  "Contact Sahil Bansal about DevOps and cloud platform roles, infrastructure reliability, AWS cost optimization or cloud migrations. Email, send a message, or book a 15-minute call.";

export const metadata: Metadata = {
  title: { default: title, template: "%s | Sahil Bansal" },
  description,
  alternates: { canonical: `${SITE_URL}/contact` },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/contact`,
    images: [{ url: OG_IMAGE_PATH, width: 1200, height: 630, alt: title }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [OG_IMAGE_PATH],
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
