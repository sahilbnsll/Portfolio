import { OG_CONTENT_TYPE, OG_SIZE, ogCard, ogPicture } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Interactive resume of Sahil Bansal";

export default async function Image() {
  return ogCard({
    kicker: "Interactive resume",
    title: "Experience in DevOps and cloud engineering",
    body: "Experience, skills, certifications and the projects behind them, filterable in one page.",
    chips: ["Buyogo", "Capgemini", "Qapita", "Xebia"],
    picture: await ogPicture("avatar"),
    pictureShape: "portrait",
  });
}
