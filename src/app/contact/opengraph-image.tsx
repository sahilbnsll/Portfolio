import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogPicture } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Contact Sahil Bansal";

export default async function Image() {
  return ogCard({
    kicker: "Contact",
    title: "Let's talk about your platform",
    body: "Open to DevOps, platform and SRE roles. Book a call or send a message.",
    chips: ["Book a call", "connect@sahilbansal.net"],
    badge: "Open to work",
    picture: await ogPicture("avatar"),
    pictureShape: "portrait",
  });
}
