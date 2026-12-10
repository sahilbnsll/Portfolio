import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Status of sahilbansal.net";

export default function Image() {
  return ogCard({
    kicker: "Status",
    title: "Is it up? Check for yourself.",
    body: "Live checks from your own browser, the latest production deploys, and the speed budgets every build must meet.",
    chips: ["Live checks", "Deploys", "Budgets"],
  });
}
