import type { Metadata } from "next";

/** Canonical production origin. Vercel redirects the apex domain here. */
export const SITE_URL = "https://www.sahilbansal.net";
export const SITE_NAME = "Sahil Bansal";
/** The job title used everywhere: metadata, share cards and structured data. */
export const JOB_TITLE = "DevOps & Platform Engineer";
export const LOCATION = "Gurugram, India";
/** Shown in search results: the name first, then the role people search for (54 chars). */
export const SITE_TITLE = `${SITE_NAME} | ${JOB_TITLE}`;
export const SITE_DESCRIPTION =
  "Sahil Bansal, DevOps & Platform Engineer in Gurugram, India, with 3+ years building reliable, cost-efficient AWS platforms on Terraform, Kubernetes and GitOps.";
/** Roles he is open to (from the contact page and home page copy). */
export const OPEN_TO = ["DevOps", "Platform", "SRE", "Cloud Infrastructure"] as const;
/** Search keywords for the root layout. Kept to what the site actually covers. */
export const SITE_KEYWORDS = [
  "Sahil Bansal",
  "sahilbnsll",
  "Sahil Bansal DevOps",
  "Sahil Bansal portfolio",
  "DevOps Engineer",
  "Cloud Engineer",
  "Infrastructure Engineer",
  "Cloud Infrastructure Engineer",
  "DevOps, Cloud & Infrastructure Engineer",
  "DevOps Engineer India",
  "DevOps Engineer Gurugram",
  "Cloud Engineer Gurugram",
  "Platform Engineer",
  "Platform Engineering",
  "Site Reliability Engineering (SRE)",
  "AWS",
  "Terraform",
  "Terragrunt",
  "Kubernetes",
  "Amazon EKS",
  "Helm",
  "ArgoCD",
  "GitOps",
  "GitHub Actions",
  "CI/CD",
  "Infrastructure as Code",
  "Observability",
  "Prometheus",
  "Grafana",
  "DevSecOps",
  "FinOps",
  "AWS cost optimization",
  "Zero-downtime migrations",
];

export const SOCIAL_LINKS = {
  linkedin: "https://linkedin.com/in/sahilbansal24",
  github: "https://github.com/sahilbnsll",
  x: "https://x.com/sahilbansalll",
  medium: "https://sahilbansal24.medium.com",
};

export const CONTACT_EMAIL = "connect@sahilbansal.net";
/** The 15-minute intro call. */
export const BOOKING_URL = "https://cal.com/sahilbansal/quick-chat-with-sahil";
/** X handle, for share-card attribution (twitter:site / twitter:creator). */
export const X_HANDLE = "@sahilbansalll";

/** Page titles end with the name, e.g. "Projects | Sahil Bansal". */
export const TITLE_TEMPLATE = `%s | ${SITE_NAME}`;

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

/**
 * Trim text to a whole word so it fits `max` characters, adding an ellipsis when cut.
 * Markdown bold markers and repeated whitespace are removed first.
 */
export function clipText(text: string, max: number): string {
  const clean = text.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.lastIndexOf(" ", max - 1);
  return clean.slice(0, cut > 0 ? cut : max - 1).replace(/[\s,.;:–-]+$/, "") + "…";
}

/**
 * A search-result description of about 150-160 characters: the text itself, plus the first of
 * `suffixes` that still fits when the text is short.
 */
export function metaDescription(text: string, suffixes: string | string[] = [], max = 160): string {
  const base = clipText(text, max);
  if (base.endsWith("…")) return base;
  const sentence = base.replace(/[.!?]?$/, (end) => end || ".");
  for (const suffix of ([] as string[]).concat(suffixes)) {
    const joined = `${sentence} ${suffix}`;
    if (joined.length <= max) return joined;
  }
  return base;
}

/** The feeds, named in the head of every page so a reader app finds them from any address. */
export const FEEDS = {
  "application/rss+xml": [{ url: "/feed.xml", title: "Sahil Bansal: writing (RSS)" }],
  "application/feed+json": [{ url: "/feed.json", title: "Sahil Bansal: writing (JSON Feed)" }],
};

type PageMetaInput = {
  /** The page part of the title; the root template adds " | Sahil Bansal". */
  title: string;
  /** Set when the title already carries the name, so the template is skipped. */
  absoluteTitle?: boolean;
  description: string;
  /** Site path, e.g. "/projects". Used for the canonical URL and og:url. */
  path: string;
  keywords?: string[];
  ogType?: "website" | "article" | "profile";
  /** Extra Open Graph fields for articles (published time, tags, section). */
  article?: { publishedTime?: string; modifiedTime?: string; section?: string; tags?: string[] };
  /** Keep the page out of search results (it is still crawlable). */
  noindex?: boolean;
  /** Up to two facts some apps (Slack, Discord) print under a shared link, e.g. ["Reading time", "6 min"]. */
  facts?: [label: string, value: string][];
  /** Canonical URL when it differs from `path` (e.g. a redirect page). */
  canonical?: string;
};

/**
 * Metadata for one page. Next replaces `openGraph` and `twitter` as whole objects when a page sets
 * them, so the site-wide fields (site name, locale, handles) are repeated here. Share images come
 * from each route's opengraph-image.tsx / twitter-image.tsx, which Next adds on its own.
 */
export function pageMetadata({
  title,
  absoluteTitle,
  description,
  path,
  keywords,
  ogType = "website",
  article,
  noindex,
  facts,
  canonical,
}: PageMetaInput): Metadata {
  const url = absoluteUrl(path);
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    // The template is repeated so this segment's children keep it: a plain string title in a
    // layout would drop the root template for every page below it.
    title: absoluteTitle ? { absolute: title, template: TITLE_TEMPLATE } : { default: title, template: TITLE_TEMPLATE },
    description,
    ...(keywords ? { keywords } : {}),
    // Next replaces `alternates` whole too, so the feeds are repeated here
    alternates: { canonical: canonical ?? url, types: FEEDS },
    ...(facts?.length
      ? { other: Object.fromEntries(facts.slice(0, 2).flatMap(([label, value], i) => [[`twitter:label${i + 1}`, label], [`twitter:data${i + 1}`, value]])) }
      : {}),
    openGraph: {
      type: ogType,
      url,
      siteName: SITE_NAME,
      locale: "en_US",
      title: fullTitle,
      description,
      ...(ogType === "article"
        ? {
            authors: [SITE_URL],
            ...(article?.publishedTime ? { publishedTime: article.publishedTime } : {}),
            ...(article?.modifiedTime ? { modifiedTime: article.modifiedTime } : {}),
            ...(article?.section ? { section: article.section } : {}),
            ...(article?.tags?.length ? { tags: article.tags } : {}),
          }
        : {}),
      ...(ogType === "profile" ? { firstName: "Sahil", lastName: "Bansal", username: "sahilbnsll" } : {}),
    },
    twitter: {
      card: "summary_large_image",
      site: X_HANDLE,
      creator: X_HANDLE,
      title: fullTitle,
      description,
    },
    ...(noindex ? { robots: { index: false, follow: true, googleBot: { index: false, follow: true } } } : {}),
  };
}

/**
 * Stable ids for the site's main entities, so every page's structured data points at the same
 * Person and WebSite instead of describing a new one each time.
 */
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** A short reference to the site's Person, for `author`, `publisher` and `mainEntity`. */
export const personRef = { "@type": "Person", "@id": PERSON_ID, name: SITE_NAME, url: SITE_URL } as const;

/** JSON for a <script type="application/ld+json">. `<` is escaped so text can never close the tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** WebSite schema. No SearchAction: search is a dialog without an address, and Google retired the box it fed. */
export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    alternateName: ["Sahil Bansal Portfolio", "sahilbansal.net"],
    url: `${SITE_URL}/`,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    about: { "@id": PERSON_ID },
    author: { "@id": PERSON_ID },
    publisher: { "@id": PERSON_ID },
    copyrightHolder: { "@id": PERSON_ID },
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
    url: `${SITE_URL}/`,
    name: SITE_TITLE,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: { "@id": PERSON_ID },
    about: { "@id": PERSON_ID },
    primaryImageOfPage: { "@type": "ImageObject", url: absoluteUrl("/opengraph-image"), width: 1200, height: 630 },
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

/**
 * An index page (the case studies, the blog) as a CollectionPage whose main entity is the ordered
 * list of what it links to, so search engines and AI crawlers read it as a list, not one article.
 */
export function collectionPageSchema({
  path,
  name,
  description,
  items,
  itemType,
}: {
  path: string;
  name: string;
  description: string;
  items: { name: string; path: string }[];
  itemType: "TechArticle" | "BlogPosting";
}) {
  const url = absoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": itemType === "BlogPosting" ? ["CollectionPage", "Blog"] : "CollectionPage",
    "@id": `${url}#page`,
    url,
    name,
    description,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": PERSON_ID },
    author: { "@id": PERSON_ID },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(item.path),
        name: item.name,
      })),
    },
  };
}

/** A plain WebPage node for an inner page, tied to the site and the Person. */
export function webPageSchema({
  type = "WebPage",
  path,
  name,
  description,
}: {
  type?: "WebPage" | "ProfilePage" | "ContactPage" | "AboutPage";
  path: string;
  name: string;
  description: string;
}) {
  const url = absoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${url}#page`,
    url,
    name,
    description,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": PERSON_ID },
    ...(type === "ProfilePage" ? { mainEntity: { "@id": PERSON_ID } } : {}),
  };
}
