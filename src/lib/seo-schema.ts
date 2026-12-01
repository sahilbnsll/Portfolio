import careerData from "@/data/career.json";
import educationData from "@/data/education.json";
import certificationsData from "@/data/certifications.json";
import {
  CONTACT_EMAIL,
  JOB_TITLE,
  PERSON_ID,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  SOCIAL_LINKS,
  absoluteUrl,
  websiteSchema,
} from "@/lib/seo";

/**
 * The site-wide Person, built from src/data so the employers, school and certificates always match
 * what the site shows. Kept apart from seo.ts because client components import seo.ts and do not
 * need these files.
 */

type Org = { name: string; href?: string };
type Cert = { name: string; organization: string; issueDate?: string; credentialUrl?: string };

const GURUGRAM = {
  "@type": "City",
  name: "Gurugram",
  containedInPlace: { "@type": "AdministrativeArea", name: "Haryana, India" },
} as const;

/** Tools and fields named across the skills, experience and case studies. */
const KNOWS_ABOUT = [
  "DevOps",
  "Cloud infrastructure",
  "Platform engineering",
  "Site reliability engineering",
  "Amazon Web Services (AWS)",
  "Amazon EKS",
  "Amazon ECS",
  "Terraform",
  "Terragrunt",
  "Infrastructure as Code",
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
  "Incident response",
  "Cloud cost optimization (FinOps)",
  "DevSecOps",
  "Data engineering (Dagster, ClickHouse)",
];

const org = ({ name, href }: Org) => ({ "@type": "Organization", name, ...(href ? { url: href } : {}) });

export function personSchema() {
  const school = (educationData.education as Org[]).map((s) => ({ ...org(s), "@type": "CollegeOrUniversity" }));
  // Employers, newest first (career.json order), leaving out freelance work. One with an open
  // position (no end date) is the current employer (worksFor); the rest are past (alumniOf).
  const companies = (careerData.career as (Org & { positions: { title: string; end?: string }[] })[])
    .filter((c) => !c.positions.every((p) => /freelance/i.test(p.title)));
  const isCurrent = (c: (typeof companies)[number]) => c.positions.some((p) => !p.end);
  const current = companies.filter(isCurrent).map(org);
  const employers = companies.filter((c) => !isCurrent(c)).map(org);
  const credentials = (certificationsData.certifications as Cert[]).map((c) => ({
    "@type": "EducationalOccupationalCredential",
    name: c.name,
    credentialCategory: "certificate",
    recognizedBy: { "@type": "Organization", name: c.organization },
    ...(c.credentialUrl ? { url: c.credentialUrl } : {}),
  }));

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": PERSON_ID,
    name: SITE_NAME,
    givenName: "Sahil",
    familyName: "Bansal",
    alternateName: "sahilbnsll",
    url: `${SITE_URL}/`,
    image: { "@type": "ImageObject", url: absoluteUrl("/img/avatar.jpg") },
    description: SITE_DESCRIPTION,
    jobTitle: JOB_TITLE,
    hasOccupation: {
      "@type": "Occupation",
      name: JOB_TITLE,
      occupationLocation: GURUGRAM,
      skills: KNOWS_ABOUT.slice(4, 22).join(", "),
    },
    homeLocation: GURUGRAM,
    address: { "@type": "PostalAddress", addressLocality: "Gurugram", addressRegion: "Haryana", addressCountry: "IN" },
    nationality: { "@type": "Country", name: "India" },
    email: `mailto:${CONTACT_EMAIL}`,
    knowsAbout: KNOWS_ABOUT,
    knowsLanguage: "en",
    ...(current.length ? { worksFor: current.length === 1 ? current[0] : current } : {}),
    alumniOf: [...school, ...employers],
    hasCredential: credentials,
    sameAs: [SOCIAL_LINKS.linkedin, SOCIAL_LINKS.github, SOCIAL_LINKS.x, SOCIAL_LINKS.medium],
  };
}

/** The graph rendered once in the root layout: the Person and the WebSite. */
export function siteGraph() {
  // Nodes inside a @graph share the outer @context.
  const strip = (node: Record<string, unknown>) => Object.fromEntries(Object.entries(node).filter(([k]) => k !== "@context"));
  return {
    "@context": "https://schema.org",
    "@graph": [strip(personSchema()), strip(websiteSchema())],
  };
}
