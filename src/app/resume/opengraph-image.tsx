import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogPicture } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Interactive resume of Sahil Bansal, DevOps, Cloud & Infrastructure Engineer";

export default async function Image() {
  return ogCard({
    kicker: "Interactive resume",
    title: "Building and running cloud platforms on AWS",
    body: "Experience, skills and certifications, filterable by technology.",
    chips: ["BNY Finserv", "Buyogo AG", "Capgemini", "Qapita Fintech"],
    picture: await ogPicture("avatar"),
    pictureShape: "portrait",
  });
}
