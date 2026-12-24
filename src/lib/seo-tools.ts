import { absoluteUrl } from "@/lib/seo";

/** Structured data for a free tool that runs in the browser (schema.org WebApplication). */
export function toolSchema(path: string, name: string, category: "BusinessApplication" | "DeveloperApplication" | "GameApplication", features: string[]) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${absoluteUrl(path)}#app`,
    name,
    url: absoluteUrl(path),
    applicationCategory: category,
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    featureList: features,
  };
}
