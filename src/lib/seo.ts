/** Canonical production origin. Vercel redirects the apex domain here. */
export const SITE_URL = "https://www.sahilbansal.net";
export const SITE_NAME = "Sahil Bansal";
/** Shown in search results: the name first, then the two roles people search for. */
export const SITE_TITLE = "Sahil Bansal | DevOps & Cloud Engineer (AWS, Kubernetes, Terraform)";
export const SITE_DESCRIPTION =
  "Sahil Bansal is a DevOps and cloud engineer in Gurugram, India, building reliable, cost-efficient infrastructure with AWS, Terraform, Kubernetes (EKS), GitOps CI/CD and observability.";
/** Search keywords for the root layout. Kept to what the site actually covers. */
export const SITE_KEYWORDS = [
  "Sahil Bansal",
  "Sahil",
  "sahilbnsll",
  "Sahil Bansal DevOps",
  "Sahil Bansal portfolio",
  "DevOps Engineer",
  "Cloud Engineer",
  "DevOps Engineer India",
  "Cloud Engineer Gurugram",
  "Site Reliability Engineer",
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
  "DevOps Engineer Portfolio",
  "Cloud Engineer Portfolio",
  "Site Reliability Engineering (SRE)",
  "AWS Infrastructure Architecture",
  "Terraform Automation",
  "Zero Downtime Deployments",
  "Production Infrastructure Engineer",
];
export const OG_IMAGE_PATH = "/og-image.png";

export const SOCIAL_LINKS = {
  linkedin: "https://linkedin.com/in/sahilbansal24",
  github: "https://github.com/sahilbnsll",
  x: "https://x.com/sahilbansalll",
  medium: "https://sahilbansal24.medium.com",
};

export const CONTACT_EMAIL = "sahilbansal.sb24@gmail.com";
/** X handle, for share-card attribution (twitter:site / twitter:creator). */
export const X_HANDLE = "@sahilbansalll";

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

/**
 * Stable ids for the site's main entities, so every page's structured data points at the same
 * Person and WebSite instead of describing a new one each time.
 */
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** A short reference to the site's Person, for `author`, `publisher` and `mainEntity`. */
export const personRef = { "@type": "Person", "@id": PERSON_ID, name: SITE_NAME, url: SITE_URL } as const;

/** Person schema shared across the site (rendered once, site-wide). */
export function personSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": PERSON_ID,
    name: SITE_NAME,
    givenName: "Sahil",
    familyName: "Bansal",
    alternateName: ["Sahil", "sahilbnsll"],
    url: SITE_URL,
    image: absoluteUrl("/img/avatar.jpg"),
    description: SITE_DESCRIPTION,
    jobTitle: "DevOps & Cloud Infrastructure Engineer",
    hasOccupation: [
      { "@type": "Occupation", name: "DevOps Engineer" },
      { "@type": "Occupation", name: "Cloud Engineer" },
    ],
    address: { "@type": "PostalAddress", addressLocality: "Gurugram", addressRegion: "Haryana", addressCountry: "IN" },
    nationality: { "@type": "Country", name: "India" },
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
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    alternateName: ["Sahil Bansal Portfolio", "sahilbansal.net"],
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    author: personRef,
    publisher: personRef,
  };
}

/**
 * The home page is a profile page about one person; this is Google's ProfilePage type, which
 * ties searches for the name to this page. Rendered on the home page only.
 */
export function profilePageSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${SITE_URL}/#profile`,
    url: SITE_URL,
    name: SITE_TITLE,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: { "@id": PERSON_ID },
    about: { "@id": PERSON_ID },
  };
}

/** Breadcrumbs for an inner page, e.g. [["Projects", "/projects"], ["LumaCV", "/projects/lumacv"]]. */
export function breadcrumbSchema(trail: [name: string, path: string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [["Home", "/"] as const, ...trail].map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: absoluteUrl(path),
    })),
  };
}
