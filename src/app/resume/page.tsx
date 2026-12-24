import { Download } from "lucide-react";
import JsonLd from "@/components/JsonLd";
import PrintButton from "@/components/resume/PrintButton";
import InteractiveResume, {
  type ResumeCert,
  type ResumeEducation,
  type ResumePost,
  type ResumeProfile,
  type ResumeProject,
  type ResumeRole,
  type ResumeSkillGroup,
} from "@/components/resume/InteractiveResume";
import { POSTS, formatDate, hrefOf, isExternal, topicOf } from "@/lib/blog";
import ResumeModes from "@/components/resume/ResumeModes";
import ResumeSheet from "@/components/resume/ResumeSheet";
import RecruiterNote from "@/components/recruiter/RecruiterNote";
import PageHeader from "@/components/PageHeader";
import { PROJECTS } from "@/lib/projects";
import careerData from "@/data/career.json";
import educationData from "@/data/education.json";
import certificationsData from "@/data/certifications.json";
import skillsData from "@/data/skills.json";
import { duration } from "@/lib/experience";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import {
  BOOKING_URL,
  CONTACT_EMAIL,
  JOB_TITLE,
  LOCATION,
  SOCIAL_LINKS,
  breadcrumbSchema,
} from "@/lib/seo";

export const metadata = metadataFor("resume");

const SUMMARY =
  "DevOps engineer with 3+ years building and running AWS platforms with Terraform, Kubernetes (EKS) and GitHub Actions. Cut AWS spend by 40% ($40K+ a year), brought deployments from 15 to 6 minutes, made provisioning 70% faster and kept a multi-tenant SaaS platform at 99.99% availability.";

// Durations are worked out here, on the server, so the client can't disagree about "now".
const ROLES: ResumeRole[] = careerData.career.flatMap((c) =>
  c.positions.map((p) => {
    const end = "end" in p ? (p.end as string) : undefined;
    return {
      company: c.name,
      href: c.href,
      title: p.title,
      start: p.start,
      end,
      duration: duration(p.start, end),
      bullets: p.description,
    };
  }),
);
const PROJECT_INDEX: ResumeProject[] = PROJECTS.flatMap((p) =>
  p.slug
    ? [
        {
          slug: p.slug,
          name: p.name,
          summary: p.summary ?? p.description,
          category: p.category ?? "",
          tags: p.tags,
          metric: p.metrics?.[0],
        },
      ]
    : [],
);
const SKILL_GROUPS: ResumeSkillGroup[] = skillsData.categories.map((c) => ({
  name: c.name,
  skills: c.skills.map((s) => ({ name: s.name, description: s.description })),
}));
const POST_INDEX: ResumePost[] = POSTS.filter((p) => !p.comingSoon).map(
  (p) => ({
    title: p.title,
    href: hrefOf(p),
    external: isExternal(p),
    date: formatDate(p.date),
    topic: topicOf(p).label,
    description: p.description,
    tags: p.tags,
    source: p.source === "Site" ? "On this site" : p.source,
  }),
);
const CERTS: ResumeCert[] = certificationsData.certifications.map((c) => ({
  name: c.name,
  organization: c.organization,
  date: c.issueDate,
  url: c.credentialUrl,
  summary: c.summary,
  featured: "featured" in c && c.featured === true,
}));
const EDUCATION: ResumeEducation[] = educationData.education.flatMap((e) =>
  e.positions.map((p) => ({
    school: e.name,
    href: e.href,
    degree: p.title,
    start: p.start,
    end: p.end,
    notes: p.description,
  })),
);
const PROFILE: ResumeProfile = {
  name: "Sahil Bansal",
  title: JOB_TITLE,
  location: LOCATION,
  email: CONTACT_EMAIL,
  bookingUrl: BOOKING_URL,
  summary: SUMMARY,
  links: [
    {
      label: "LinkedIn",
      href: SOCIAL_LINKS.linkedin,
      display: "in/sahilbansal24",
    },
    { label: "GitHub", href: SOCIAL_LINKS.github, display: "sahilbnsll" },
    { label: "Medium", href: SOCIAL_LINKS.medium, display: "Medium" },
    {
      label: "Website",
      href: "https://www.sahilbansal.net",
      display: "sahilbansal.net",
    },
  ],
  numbers: [
    { value: "40%", label: "AWS spend cut ($40K+ a year)" },
    { value: "15→6", label: "Minutes per deployment" },
    { value: "70%", label: "Faster environment provisioning" },
    { value: "99.99%", label: "Multi-tenant platform availability" },
  ],
};

export default function ResumePage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([["Résumé", "/resume"]])} />
      <JsonLd data={pageSchemaFor("resume", "ProfilePage")} />
      <div data-no-print>
        <PageHeader
          eyebrow="Résumé · updated December 2026"
          chapter="III"
          bubble="The one-page version. The PDF is the same page."
          title={
            <>
              The short version,{" "}
              <em className="italic text-accent">searchable.</em>
            </>
          }
          lead="The whole résumé, searchable: experience, skills, case studies, writing and certifications. Pick a technology or click a skill and every section answers. Switch to the sheet to print it on one page."
        />
        <RecruiterNote className="container-page max-w-[60rem] pb-6" />
      </div>
      <div className="container-page max-w-[60rem] pb-12 print:max-w-none print:p-0">
        <ResumeModes
          actions={
            <>
              <PrintButton />
              <a href="/resume.pdf" download className="btn-primary">
                <Download className="size-4" aria-hidden /> Download PDF
              </a>
            </>
          }
          interactive={
            <InteractiveResume
              profile={PROFILE}
              roles={ROLES}
              skills={SKILL_GROUPS}
              projects={PROJECT_INDEX}
              posts={POST_INDEX}
              certifications={CERTS}
              education={EDUCATION}
            />
          }
          sheet={<ResumeSheet summary={SUMMARY} />}
        />
      </div>
    </>
  );
}
