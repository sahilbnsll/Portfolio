import JsonLd from "@/components/JsonLd";
import { PROJECTS } from "@/lib/projects";
import { getProjectSlug } from "@/lib/project-utils";
import { JOB_TITLE, absoluteUrl, clipText, personRef } from "@/lib/seo";

// Languages that appear in project tags, for SoftwareSourceCode.programmingLanguage.
const LANGUAGES: Record<string, string> = {
  TypeScript: "TypeScript",
  "Vanilla JS": "JavaScript",
  JavaScript: "JavaScript",
  "Node.js": "JavaScript",
  Python: "Python",
  HTML5: "HTML",
  CSS3: "CSS",
};

/**
 * A project with public source code also gets a SoftwareSourceCode entry pointing at its
 * repository, next to the case study's TechArticle (page.tsx). Only links present in
 * projects.json are used.
 */
export default function ProjectLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  const project = PROJECTS.find((p) => getProjectSlug(p) === params.slug);
  const repo = project?.links?.find((l) => /^https:\/\/github\.com\//.test(l.href))?.href;
  const live = project?.links?.find((l) => l.name === "Live")?.href;
  const languages = Array.from(new Set((project?.tags ?? []).map((t) => LANGUAGES[t]).filter(Boolean)));

  return (
    <>
      {project && repo ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "SoftwareSourceCode",
            name: project.name,
            description: clipText(project.summary ?? project.description, 300),
            codeRepository: repo,
            ...(languages.length ? { programmingLanguage: languages } : {}),
            ...(live ? { targetProduct: { "@type": "SoftwareApplication", name: project.name, url: live } } : {}),
            keywords: project.tags.join(", "),
            url: absoluteUrl(`/projects/${params.slug}`),
            author: { ...personRef, jobTitle: JOB_TITLE },
          }}
        />
      ) : null}
      {children}
    </>
  );
}
