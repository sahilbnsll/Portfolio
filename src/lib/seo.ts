/** Canonical production origin. Vercel redirects the apex domain here. */
export const SITE_URL = "https://www.sahilbansal.net";
export const SITE_NAME = "Sahil Bansal";
export const SITE_TITLE = "Sahil Bansal | DevOps & Cloud Infrastructure Engineer";
export const SITE_DESCRIPTION =
  "DevOps and cloud platform engineer working with AWS, Terraform, Kubernetes (EKS), GitOps CI/CD, observability and FinOps to build reliable, cost-efficient infrastructure.";
/** Search keywords for the root layout. Kept to what the site actually covers. */
export const SITE_KEYWORDS = [
  "Sahil Bansal",
  "DevOps Engineer",
  "Cloud Platform Engineer",
  "Platform Engineering",
  "AWS",
  "Terraform",
  "Kubernetes",
  "Amazon EKS",
  "Helm",
  "ArgoCD",
  "GitOps",
  "GitHub Actions",
  "CI/CD",
  "Observability",
  "Prometheus",
  "Grafana",
  "FinOps",
  "AWS cost optimization",
  "Infrastructure as Code",
  "DevSecOps",
];
export const OG_IMAGE_PATH = "/og-image.png";

export const SOCIAL_LINKS = {
  linkedin: "https://linkedin.com/in/sahilbansal24",
  github: "https://github.com/sahilbnsll",
  x: "https://x.com/sahilbansalll",
  medium: "https://sahilbansal24.medium.com",
};

export const CONTACT_EMAIL = "connect@sahilbansal.net";

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

/** Person schema shared across the site (rendered once, site-wide). */
export function personSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: SITE_NAME,
    url: SITE_URL,
    jobTitle: "DevOps & Cloud Infrastructure Engineer",
    email: `mailto:${CONTACT_EMAIL}`,
    knowsAbout: [
      "Amazon Web Services (AWS)",
      "Amazon EKS",
      "Amazon ECS",
      "Terraform",
      "Kubernetes",
      "Helm",
      "ArgoCD",
      "Karpenter",
      "GitOps",
      "Docker",
      "CI/CD",
      "GitHub Actions",
      "Prometheus",
      "Grafana",
      "Observability",
      "Incident Response",
      "Cloud Cost Optimization (FinOps)",
      "DevSecOps",
      "Infrastructure as Code",
      "Cloud Architecture",
      "Data Engineering (Dagster, ClickHouse)",
    ],
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "University of Petroleum and Energy Studies",
      url: "https://www.upes.ac.in",
    },
    sameAs: [SOCIAL_LINKS.linkedin, SOCIAL_LINKS.github, SOCIAL_LINKS.medium, SOCIAL_LINKS.x],
  };
}

/** WebSite schema, enables sitelinks search box eligibility metadata. */
export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    author: { "@type": "Person", name: SITE_NAME, url: SITE_URL },
  };
}
