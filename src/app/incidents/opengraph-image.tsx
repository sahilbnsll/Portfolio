import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for this page (renderer and look: src/lib/og.tsx).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Incident postmortems";

export default function Image() {
  return ogCard({
    kicker: "Incidents",
    title: "What broke, and what changed after",
    body: "A blameless postmortem, the incidents from every case study by severity, and the Terraform and pipeline artefacts.",
    chips: ["Postmortems", "By severity", "Artefacts"],
  });
}
