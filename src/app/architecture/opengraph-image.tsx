import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

// Share card for /architecture (it redirects to the home page's architecture section). The steps
// are short names for the walkthrough in src/data/architecture.ts, which isn't imported here
// because it pulls in the icon library (edge functions have a 1 MB limit).
export const runtime = "edge";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt =
  "Cloud architecture by Sahil Bansal: a request through a multi-tenant AWS platform, and a change through a GitOps delivery pipeline";

export default function Image() {
  return ogCard({
    kicker: "Cloud architecture · Systems",
    title: "How a request is served, and how a change ships",
    flows: [
      { label: "Request", steps: ["Clients", "NLB / ALB", "EKS", "SQS workers", "Database"] },
      { label: "Delivery", steps: ["Pull request", "CI matrix", "Docker image", "GitOps deploy", "SLOs"] },
    ],
  });
}
