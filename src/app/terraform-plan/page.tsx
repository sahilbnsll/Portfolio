import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import PlanChecker from "@/components/tools/PlanChecker";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { absoluteUrl, breadcrumbSchema } from "@/lib/seo";
import { toolSchema } from "@/lib/seo-tools";

export const metadata = metadataFor("tfplan");

const CHECKS = [
  ["Data that would be lost", "Databases, buckets, disks, keys, secrets and user pools that are deleted or replaced, and whether a last snapshot is kept."],
  ["Doors opened to the internet", "Security group and firewall rules from anywhere, public databases, public buckets. Only ones this plan opens, not ones already there."],
  ["Too much access", "Policies with every action on every resource, roles anyone can take on, AdministratorAccess."],
  ["Outages", "Load balancers, clusters, networks and DNS that go away, or come back after a gap. Database restarts and Kubernetes upgrades."],
  ["Renames planned as deletes", "One resource removed and the same kind added: it writes the `moved` block for you."],
  ["The wrong workspace", "A plan that removes a third of everything usually isn't what anyone meant."],
];

/** /terraform-plan: a second pair of eyes on a Terraform plan, in the browser. */
export default function TerraformPlanPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([["Terraform plan checker", "/terraform-plan"]])} />
      <JsonLd data={pageSchemaFor("tfplan")} />
      <JsonLd
        data={toolSchema("/terraform-plan", "Terraform plan checker", "DeveloperApplication", [
          "Reads terraform plan text or terraform show -json",
          "Flags data loss, public exposure, broad IAM and outages",
          "Writes moved blocks for renames",
          "Copies a pull request comment",
        ])}
      />
      <PageHeader
        eyebrow="Terraform plan checker"
        bubble="“2 to destroy” deserves a second look."
        title={
          <>
            Is it safe <span className="italic text-accent">to apply?</span>
          </>
        }
        lead="Paste a Terraform plan and see what it would delete, replace or open to the internet before you type yes."
      />
      <div className="container-page pb-20">
        <PlanChecker url={absoluteUrl("/terraform-plan")} />
      </div>
      <section aria-labelledby="plan-checks" className="container-page pb-16">
        <h2 id="plan-checks" className="display text-3xl">
          What it looks for
        </h2>
        <dl className="mt-8 grid gap-x-12 gap-y-7 md:grid-cols-2">
          {CHECKS.map(([name, about]) => (
            <div key={name} className="border-t-2 border-frame pt-4">
              <dt className="font-bold">{name}</dt>
              <dd className="mt-1.5 max-w-prose leading-relaxed text-ink-2">{about.replace(/`/g, "")}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 max-w-prose leading-relaxed text-ink-2">
          It knows AWS best, and the common Google Cloud, Azure and Kubernetes resources. It can&apos;t see what depends on these outside Terraform,
          so a person should still read the plan. I moved a whole platform into Terraform this way:{" "}
          <Link href="/projects/iac-migration" className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">
            the case study
          </Link>
          .
        </p>
      </section>
    </>
  );
}
