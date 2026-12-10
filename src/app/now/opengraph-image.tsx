import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "What Sahil Bansal is working on now";

export default function Image() {
  return ogCard({
    kicker: "Now",
    title: "What I'm working on now",
    body: "Building BNYPay's AWS foundation at BNY Finserv, writing about production, and what I'm open to next.",
    chips: ["BNY Finserv", "AWS", "Open to roles"],
  });
}
