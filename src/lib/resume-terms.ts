/** The technologies the résumé can be read by. */
export const FILTERS = ["AWS", "Terraform", "Kubernetes", "Docker", "GitHub Actions", "Observability", "Security", "Cost"] as const;

/** What else counts as a mention of each filter, so "EKS" lights up Kubernetes and AWS. */
const ALIASES: Record<string, string[]> = {
  aws: ["aws", "ec2", "ecs", "eks", "rds", "s3", "iam", "vpc", "lambda", "cloudfront", "cloudformation", "ecr", "fargate", "sso", "codebuild", "route 53", "cloudwatch"],
  terraform: ["terraform", "iac", "infrastructure as code", "clickops", "terragrunt", "provisioning"],
  kubernetes: ["kubernetes", "k8s", "eks", "helm", "kubectl", "karpenter", "argocd", "gitops"],
  docker: ["docker", "container", "multi-stage", "compose"],
  "github actions": ["github actions", "ci/cd", "workflow", "pipeline", "jenkins", "codebuild"],
  observability: ["observability", "prometheus", "grafana", "alert", "monitoring", "metrics", "sli", "slo", "on-call", "uptime", "99.9"],
  security: ["security", "auth0", "sso", "iam", "trivy", "scan", "devsecops", "secrets", "least privilege", "governance", "access"],
  cost: ["cost", "spend", "savings", "finops", "$", "rightsizing", "spot", "budget"],
};

export const termsFor = (filter: string) => ALIASES[filter.toLowerCase()] ?? [filter.toLowerCase()];
/** Whether a line is about a filter (or a word someone typed). */
export const mentions = (text: string, filter: string) => {
  const lower = text.toLowerCase();
  return termsFor(filter).some((t) => lower.includes(t));
};
