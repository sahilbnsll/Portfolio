import { z } from "zod";

export const CONTACT_TOPICS = [
  "Full-time role",
  "Contract or freelance",
  "Infrastructure question",
  "Just saying hi",
] as const;

export const CONTACT_MESSAGE_MAX = 2000;

export const ContactFormSchema = z.object({
  // No topic picked comes through as null.
  topic: z.enum(CONTACT_TOPICS).nullish(),
  name: z
    .string()
    .trim()
    .min(1, { message: "Enter your name." })
    .min(2, { message: "Use at least 2 characters for your name." })
    .max(100, { message: "Keep your name under 100 characters." }),
  email: z
    .string()
    .trim()
    .min(1, { message: "Enter your email address so I can reply." })
    .email("Enter an email address like you@company.com."),
  message: z
    .string()
    .trim()
    .min(1, { message: "Write a short message so I know what this is about." })
    .max(CONTACT_MESSAGE_MAX, { message: `Keep your message under ${CONTACT_MESSAGE_MAX.toLocaleString("en-US")} characters.` }),
});

const iconLink = z.object({
  name: z.string(),
  href: z.string().url(),
  icon: z.enum(["external-link", "github", "linkedin", "twitter", "mail"]),
});
export type IconLink = z.infer<typeof iconLink>;

const projectDetail = z.object({
  overview: z.string().optional(),
  problem: z.string().optional(),
  solution: z.string().optional(),
  tradeoffs: z.string().optional(),
  results: z.array(z.string()).optional(),
  architectureMermaid: z.string().optional(),
  beforeAfter: z
    .array(
      z.object({
        label: z.string(),
        before: z.string(),
        after: z.string(),
      }),
    )
    .optional(),
  stackHighlights: z.array(z.string()).optional(),
  /** Short animated pictures with a title and a sentence ("What I built"); each `visual` is an id in components/projects/visuals.ts. */
  features: z.array(z.object({ visual: z.string(), title: z.string(), body: z.string() })).optional(),
  architecture: z.array(z.object({
    title: z.string(),
    component: z.string(),
    detail: z.string(),
  })).optional(),
  decisions: z.array(z.object({
    title: z.string(),
    context: z.string(),
    decision: z.string(),
  })).optional(),
  pipeline: z.array(z.object({
    stage: z.string(),
    tool: z.string(),
    detail: z.string(),
  })).optional(),
  incidents: z.array(z.object({
    title: z.string(),
    severity: z.string(),
    resolution: z.string(),
    lesson: z.string(),
  })).optional(),
});

const project = z.object({
  name: z.string(),
  description: z.string(),
  /** Short impact line for cards (rendered on the project grid). */
  summary: z.string().optional(),
  image: z.string().optional(),
  /** "contain" shows the picture whole on white (logos); the default fills the 16:9 box (screenshots, diagrams). */
  imageFit: z.enum(["cover", "contain"]).optional(),
  tags: z.array(z.string()),
  /** The project's book on the Work page (components/projects/Shelf.tsx). */
  shelf: z
    .object({
      /** Short name for the spine. */
      title: z.string(),
      /** The one result it is known for, and what that number is. */
      figure: z.string(),
      label: z.string(),
      row: z.enum(["production", "side"]),
      /** The picture's own background colour, for the space around it on the cover. */
      mat: z.string().optional(),
    }),
  category: z
    .enum([
      "Infrastructure & DevOps",
      "CI/CD",
      "Security",
      "Data & Analytics",
      "Automation & AI",
      "Web Apps",
    ])
    .optional(),
  /** Internal case-study path, e.g. /projects/zabesync */
  href: z.string().optional(),
  /** Explicit slug; otherwise derived from href */
  slug: z.string().optional(),
  /** Last meaningful change to the case study, YYYY-MM-DD (sitemap lastModified, JSON-LD dateModified). */
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  /** Short impact lines for cards (legacy) */
  metrics: z.array(z.string()).optional(),
  detail: projectDetail.optional(),
  links: z.array(iconLink),
});
export const projectSchema = z.object({ projects: z.array(project) });
export type Project = z.infer<typeof project>;

const experiencePosition = z.object({
  title: z.string(),
  start: z.string(),
  end: z.string().optional(),
  description: z.array(z.string()).optional(),
  links: z.array(iconLink).optional(),
});
export type ExperiencePosition = z.infer<typeof experiencePosition>;

const experience = z.object({
  name: z.string(),
  href: z.string(),
  logo: z.string(),
  positions: z.array(experiencePosition).min(1),
});
export type Experience = z.infer<typeof experience>;

export const careerSchema = z.object({ career: z.array(experience) });
export const educationSchema = z.object({ education: z.array(experience) });
export const socialSchema = z.object({ socials: z.array(iconLink) });
