/**
 * Content for the "cloud architecture & systems" walkthrough (SystemWalkthrough.tsx):
 * the request path through the merchant platform and the delivery pipeline.
 * Content carried over unchanged from the former ArchitectureDiagram and CICDPipeline components.
 */
import { Activity, Boxes, Database, FlaskConical, GitPullRequest, Network, Package, Rocket, Users, Workflow, Zap } from "lucide-react";

export type TopologyNode = {
  id: string;
  label: string;
  subtitle: string;
  icon: typeof Users;
  tech: string[];
  protocol: string;
  challenge: string;
  decision: string;
  metric: { value: string; label: string };
  specCode: { filename: string; code: string };
};

export const TOPOLOGY: TopologyNode[] = [
  {
    id: "ingress",
    label: "Merchant Clients",
    subtitle: "Ingress Traffic",
    icon: Users,
    tech: ["500+ Tenants", "SFTP Clients", "REST Consumers"],
    protocol: "TCP:22 / HTTPS:443",
    challenge:
      "500+ independent merchants requiring isolated credential boundaries, private directory trees, and zero cross-tenant visibility.",
    decision:
      "Per-tenant chroot directory containment with automated credential rotation managed through Terraform and AWS Secrets Manager.",
    metric: { value: "100%", label: "Tenant Isolation" },
    specCode: {
      filename: "transfer-family.tf",
      code: `resource "aws_transfer_user" "merchant" {
  server_id      = aws_transfer_server.sftp.id
  user_name      = each.key
  role           = aws_iam_role.sftp_tenant.arn
  home_directory = "/bucket/tenants/\${each.key}"
}`,
    },
  },
  {
    id: "routing",
    label: "Dual Load Balancer",
    subtitle: "Traffic Ingress",
    icon: Network,
    tech: ["AWS NLB", "AWS ALB", "AWS WAF"],
    protocol: "L4 TCP + L7 HTTP",
    challenge:
      "SFTP runs over raw TCP (port 22) which standard ALBs cannot terminate, while HTTP APIs require WAF inspection and TLS offloading.",
    decision:
      "Dual Ingress Architecture: Network Load Balancer (NLB) handles low-latency TCP:22 SFTP, while Application Load Balancer (ALB) terminates HTTPS with WAF rules.",
    metric: { value: "99.99%", label: "Ingress Uptime" },
    specCode: {
      filename: "dual-lb.tf",
      code: `# NLB for raw TCP:22 (SFTP)
resource "aws_lb_listener" "sftp" {
  load_balancer_arn = aws_lb.nlb.arn
  port              = 22
  protocol          = "TCP"
  default_action { type = "forward" }
}`,
    },
  },
  {
    id: "compute",
    label: "EKS Cluster",
    subtitle: "Compute & Orchestration",
    icon: Boxes,
    tech: ["Kubernetes 1.29", "Karpenter", "Helm"],
    protocol: "mTLS / VPC Mesh",
    challenge:
      "Multi-tenant compute demand with unpredictable burst spikes; static node pools caused either high idle cloud bills or throttling.",
    decision:
      "Namespace-per-tenant Kubernetes partitioning with hard ResourceQuotas and Karpenter for sub-minute just-in-time spot instance provisioning.",
    metric: { value: "40%", label: "Cost Reduction" },
    specCode: {
      filename: "karpenter-nodepool.yaml",
      code: `apiVersion: karpenter.sh/v1beta1
kind: NodePool
metadata:
  name: tenant-burst-pool
spec:
  template:
    spec:
      requirements:
        - key: "karpenter.sh/capacity-type"
          operator: In
          values: ["spot", "on-demand"]`,
    },
  },
  {
    id: "services",
    label: "Async Processing",
    subtitle: "Workers & Queues",
    icon: Workflow,
    tech: ["AWS SQS FIFO", "FastAPI", "Celery"],
    protocol: "Event-Driven",
    challenge:
      "Merchants frequently re-upload batch catalogs or retry webhooks, creating duplicate processing records and data anomalies.",
    decision:
      "Event-driven architecture utilizing AWS SQS FIFO queues with content-based deduplication keys and automated Dead-Letter Queues (DLQ).",
    metric: { value: "0", label: "Duplicate Records" },
    specCode: {
      filename: "sqs-pipeline.tf",
      code: `resource "aws_sqs_queue" "merchant_events" {
  name                        = "merchant-events.fifo"
  fifo_queue                  = true
  content_based_deduplication = true
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.dlq.arn
    maxReceiveCount     = 3
  })
}`,
    },
  },
  {
    id: "database",
    label: "Database Layer",
    subtitle: "Data Persistence",
    icon: Database,
    tech: ["PostgreSQL RDS", "PgBouncer", "Read Replicas"],
    protocol: "Postgres Wire / SSL",
    challenge:
      "500+ merchants executing queries against shared database tables without cross-tenant leakage or connection pool exhaustion.",
    decision:
      "PostgreSQL Row-Level Security (RLS) enforcing tenant isolation at the engine level, fronted by PgBouncer transaction connection pooling.",
    metric: { value: "<12ms", label: "P95 Read Latency" },
    specCode: {
      filename: "tenant-rls.sql",
      code: `ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_policy ON transactions
  AS RESTRICTIVE
  USING (tenant_id = current_setting('app.current_tenant_id'));`,
    },
  },
  {
    id: "observability",
    label: "Observability",
    subtitle: "Telemetry & SRE",
    icon: Activity,
    tech: ["Prometheus", "Grafana", "Alertmanager"],
    protocol: "OpenTelemetry / Push",
    challenge:
      "Severe on-call alert fatigue from raw infrastructure alerts across hundreds of noisy per-tenant client workloads.",
    decision:
      "Shifted to Service Level Indicator (SLI) and Error Budget alerting focusing exclusively on user-impacting latency and failure thresholds.",
    metric: { value: "<5m", label: "MTTR Resolution" },
    specCode: {
      filename: "alerts.yaml",
      code: `- alert: HighErrorBudgetBurn
  expr: rate(http_requests_total{status=~"5.."}[5m]) 
        / rate(http_requests_total[5m]) > 0.01
  for: 2m
  labels: { severity: critical }`,
    },
  },
];

/** Order of the request path, ingress to telemetry. */
export const TOPOLOGY_ORDER = ["ingress", "routing", "compute", "services", "database", "observability"];

export type PipelineStage = {
  id: string;
  label: string;
  subtitle: string;
  icon: typeof GitPullRequest;
  tools: string[];
  duration: string;
  gate: string;
  execution: string;
  rollback: string;
  status: "success" | "running";
};

export const PIPELINE: PipelineStage[] = [
  {
    id: "push",
    label: "1. PR & Merge",
    subtitle: "Branch Protection",
    icon: GitPullRequest,
    tools: ["GitHub", "CODEOWNERS"],
    duration: "~0s",
    gate: "Strict branch protection requiring 1+ peer review and passing checks on main.",
    execution:
      "Conventional commit enforcement (semantic versioning triggers), automated changelog generation, and merge queue synchronization.",
    rollback: "Instant commit revert via protected PR.",
    status: "success",
  },
  {
    id: "ci",
    label: "2. Fast Matrix CI",
    subtitle: "Static Validation",
    icon: Zap,
    tools: ["GitHub Actions", "Biome", "tsc"],
    duration: "~42s",
    gate: "Fail-fast on any linter warning, type check error, or security secret leak scan.",
    execution:
      "Parallelized matrix execution across multiple runners: ESLint, TypeScript compiler, Trivy security vulnerability scanner, and TruffleHog secrets detection.",
    rollback: "Pipeline terminates immediately; PR merge is strictly blocked.",
    status: "success",
  },
  {
    id: "build",
    label: "3. Docker & Artifact",
    subtitle: "Container Packaging",
    icon: Package,
    tools: ["Docker Buildx", "AWS ECR"],
    duration: "~1m 45s",
    gate: "Hermetic build verification with SHA-256 image digest validation.",
    execution:
      "Multi-stage Docker builds using Buildx cache mounts and GitHub Actions cache backend. Minimal distroless base images tagged with git SHA and semver.",
    rollback: "Build failure prevents registry publishing; previous image remains current.",
    status: "success",
  },
  {
    id: "test",
    label: "4. Integration Suite",
    subtitle: "Verification Gates",
    icon: FlaskConical,
    tools: ["Jest", "Testcontainers", "Postgres"],
    duration: "~2m 50s",
    gate: "80%+ test coverage gate, zero regression tolerance, clean DB migration test.",
    execution:
      "Spins up ephemeral PostgreSQL and Redis instances via Testcontainers. Executes full schema migrations, tenant isolation security tests, and idempotent worker contract runs.",
    rollback: "Artifact rejected; deploy phase is never triggered.",
    status: "success",
  },
  {
    id: "deploy",
    label: "5. GitOps Deploy",
    subtitle: "Continuous Delivery",
    icon: Rocket,
    tools: ["ArgoCD", "Helm", "Terraform"],
    duration: "~3m 15s",
    gate: "Automated pre-sync health checks and canary traffic progression.",
    execution:
      "ArgoCD detects Git manifest commit, performs dry-run diff, and orchestrates zero-downtime rolling update on AWS EKS cluster with Karpenter auto-scaling capacity.",
    rollback: "Automated ArgoCD auto-rollback to previous healthy revision on probe failure.",
    status: "success",
  },
  {
    id: "monitor",
    label: "6. SLO Monitoring",
    subtitle: "Live Telemetry",
    icon: Activity,
    tools: ["Prometheus", "Grafana", "Slack Alertmanager"],
    duration: "Continuous",
    gate: "Post-deployment error budget burn rate and P95 latency sanity threshold.",
    execution:
      "Automated synthetic smoke tests fire against live canary endpoints. Alertmanager validates that 5xx error rate remains below 0.01% of overall ingress traffic.",
    rollback: "Automated P1 page to on-call with automatic traffic diversion.",
    status: "running",
  },
];
