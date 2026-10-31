import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogPicture } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Contact Sahil Bansal, open to DevOps, Platform, SRE and Cloud Infrastructure roles";

export default async function Image() {
  return ogCard({
    kicker: "Contact · Gurugram, India (IST)",
    title: "Let's talk about your platform",
    body: "Open to DevOps, Platform, SRE and Cloud Infrastructure roles. Email, or book a 15-minute call.",
    chips: ["connect@sahilbansal.net", "Book a call"],
    badge: "Open to work",
    picture: await ogPicture("avatar"),
    pictureShape: "portrait",
  });
}
