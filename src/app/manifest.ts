import type { MetadataRoute } from "next";
import { JOB_TITLE, SITE_NAME } from "@/lib/seo";

// Web app manifest, served at /manifest.webmanifest and linked from every page by Next.
// Icons are the existing PNGs in /public (not maskable: the artwork reaches the edges).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${SITE_NAME} | ${JOB_TITLE}`,
    short_name: SITE_NAME,
    description:
      "Portfolio of Sahil Bansal, DevOps, Cloud & Infrastructure Engineer: case studies, interactive resume and writing on AWS, Terraform, Kubernetes and CI/CD.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "en",
    dir: "ltr",
    orientation: "any",
    background_color: "#F8F7F3",
    theme_color: "#F8F7F3",
    categories: ["portfolio", "technology", "developer"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png", purpose: "any" },
    ],
    shortcuts: [
      { name: "Projects", url: "/projects", description: "DevOps and cloud infrastructure case studies" },
      { name: "Resume", url: "/resume", description: "Interactive resume" },
      { name: "Blog", url: "/blog", description: "Articles on DevOps, cloud and infrastructure" },
      { name: "Contact", url: "/contact", description: "Email or book a call" },
    ],
  };
}
