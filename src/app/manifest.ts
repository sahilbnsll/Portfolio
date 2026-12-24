import type { MetadataRoute } from "next";
import { JOB_TITLE, SITE_NAME } from "@/lib/seo";

// Web app manifest, served at /manifest.webmanifest and linked from every page by Next.
// The maskable icon is the same artwork with room around it, so Android can crop it to any shape.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${SITE_NAME} | ${JOB_TITLE}`,
    short_name: SITE_NAME,
    description:
      "Portfolio of Sahil Bansal, DevOps & Platform Engineer: case studies, resume and writing on AWS, Terraform, Kubernetes and CI/CD.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "en",
    dir: "ltr",
    orientation: "any",
    background_color: "#F6F3EC",
    theme_color: "#F6F3EC",
    categories: ["portfolio", "technology", "developer"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png", purpose: "any" },
    ],
    shortcuts: [
      { name: "Recruiter mode", url: "/recruiter", description: "Screening facts, proof and references on one page" },
      { name: "Projects", url: "/projects", description: "DevOps and cloud infrastructure case studies" },
      { name: "Resume", url: "/resume", description: "Printable resume" },
      { name: "Blog", url: "/blog", description: "Articles on DevOps, cloud and infrastructure" },
      { name: "Contact", url: "/contact", description: "Email or book a call" },
    ],
  };
}
