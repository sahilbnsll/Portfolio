import type { Metadata } from "next";
import { NotFoundPage } from "@/components/ui/404-page-not-found";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you're looking for doesn't exist. Head back to Sahil Bansal's portfolio for projects, writing and contact details.",
  robots: { index: false, follow: true },
  // No canonical: it would otherwise inherit the home page's.
  alternates: { canonical: null },
};

export default function NotFound() {
  return <NotFoundPage />;
}
