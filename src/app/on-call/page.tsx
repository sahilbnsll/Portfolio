import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import OnCall from "@/components/oncall/OnCall";
import { item, REPORT_001 } from "@/lib/incidents";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { absoluteUrl, breadcrumbSchema } from "@/lib/seo";

export const metadata = metadataFor("oncall");

/** /on-call: incident report #001, playable. */
export default function OnCallPage() {
  const fix = REPORT_001.sections.find((s) => s.heading === "Fix Applied")?.lines.map(item) ?? [];
  return (
    <>
      <JsonLd data={breadcrumbSchema([["Incidents", "/incidents"], ["You're on call", "/on-call"]])} />
      <JsonLd data={pageSchemaFor("oncall")} />
      <PageHeader
        eyebrow="Playable incident"
        bubble="This one really paged me."
        title={
          <>
            You&apos;re <span className="italic text-accent">on call.</span>
          </>
        }
        lead="A P1 from my merchant platform, handed to you. Find what's wrong before the shift ends, then compare notes with what I did."
      />
      <div className="container-page pb-16">
        <OnCall realFix={fix} url={absoluteUrl("/on-call")} />
        <p className="mt-10 max-w-2xl text-sm leading-relaxed text-ink-2">
          The symptoms, the cause, the fixes and the numbers before and after come from{" "}
          <Link href="/incidents" className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">
            my postmortem
          </Link>
          . The log lines, how long each move takes and what the wrong ones do are written for the game.
        </p>
      </div>
    </>
  );
}
