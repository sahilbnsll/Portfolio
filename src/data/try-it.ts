/** Which of the site's tools belongs under which case study or essay. */
export const TOOLS = {
  "/aws-savings": { name: "AWS savings estimator", says: "Read a real bill and get a plan to cut it." },
  "/terraform-plan": { name: "Terraform plan checker", says: "Paste a plan and see what it would delete or expose." },
  "/break-it": { name: "Break the system", says: "Switch off a zone or flood it, and watch what happens." },
  "/on-call": { name: "You're on call", says: "A pager goes off. Find the cause before the clock runs out." },
  "/downtime": { name: "Downtime calculator", says: "Turn an uptime promise into minutes and money." },
  "/job-match": { name: "Job match", says: "Paste a job description and see what fits, and what doesn't." },
} as const;
export type ToolPath = keyof typeof TOOLS;

export const TRY_IT: Record<string, ToolPath[]> = {
  "/projects/merchant-platform": ["/break-it", "/aws-savings"],
  "/projects/iac-migration": ["/terraform-plan", "/aws-savings"],
  "/projects/observability-platform": ["/on-call", "/downtime"],
  "/projects/data-pipeline": ["/aws-savings"],
  "/projects/cicd-optimization": ["/break-it"],
  "/blog/from-clickops-to-terraform": ["/terraform-plan", "/aws-savings"],
  "/blog/terragrunt-is-not-a-silver-bullet": ["/terraform-plan"],
  "/blog/you-dont-need-dynamodb-for-terraform-state-locking-anymore": ["/terraform-plan"],
  "/blog/your-pipeline-has-more-access-than-your-engineers": ["/terraform-plan"],
  "/blog/observability-oncall-actually-uses": ["/on-call", "/downtime"],
  "/blog/setting-up-seq-logging-alerts-across-multiple-channels": ["/on-call", "/aws-savings"],
  "/blog/zero-downtime-database-migrations-are-usually-a-lie": ["/downtime", "/break-it"],
  "/blog/the-hpa-connection-tax-why-horizontal-scaling-is-crashing-your-database": ["/break-it", "/aws-savings"],
};
