import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogPicture } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Sahil Bansal, DevOps engineer: facts, proof and references for recruiters";

export default async function Image() {
  return ogCard({
    kicker: "Recruiter mode",
    title: "Sahil Bansal, DevOps engineer",
    body: "Screening facts, results with proof, references, and a check against your own job description.",
    chips: ["Facts", "Proof", "References"],
    badge: "Open to work",
    picture: await ogPicture("avatar"),
    pictureShape: "portrait",
  });
}
