import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import JobMatch from "@/components/tools/JobMatch";
import { KNOWN } from "@/lib/jobmatch";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { breadcrumbSchema } from "@/lib/seo";

export const metadata = metadataFor("jobmatch");

/** /job-match: a recruiter pastes a job ad and sees the proof, and the gaps. */
export default function JobMatchPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([["Job match", "/job-match"]])} />
      <JsonLd data={pageSchemaFor("jobmatch")} />
      <PageHeader
        eyebrow="Job match"
        bubble="I'd rather you knew the gaps now."
        title={
          <>
            Am I right <span className="italic text-accent">for the role?</span>
          </>
        }
        lead="Paste a job description. You'll see what I've done that fits, with a link to each piece of work, and what I haven't."
      />
      <div className="container-page pb-20">
        <JobMatch />
      </div>
      <p className="container-page max-w-prose pb-16 leading-relaxed text-ink-2 lg:max-w-page">
        It knows the names of {Math.floor(KNOWN / 50) * 50}+ tools and practices from across the tech industry, so it can still miss something new
        or written in other words. For the full story, read{" "}
        <Link href="/resume" className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">
          the résumé
        </Link>
        .
      </p>
    </>
  );
}
