// The "engineering philosophy" principles on the home page: four defaults, in the owner's words.
// `visual` names the small animated picture each one gets (src/components/philosophy/visuals.tsx).

export type VisualId = "stateless" | "failure" | "observability" | "iac";

export type Principle = {
  id: VisualId;
  title: string;
  body: string;
};

export const PRINCIPLES: Principle[] = [
  {
    id: "stateless",
    title: "Stateless by Default",
    body: "Push state to databases, caches, object stores. Compute is cheap; state is a liability.",
  },
  {
    id: "failure",
    title: "Design for Failure",
    body: "Retries, circuit breakers, graceful degradation. If it can't survive a node down at 3 AM, it's not prod-ready.",
  },
  {
    id: "observability",
    title: "Observability > Monitoring",
    body: "Monitoring says it's broken. Observability says why. Structured logs, traces, SLI-driven alerts.",
  },
  {
    id: "iac",
    title: "IaC or It Didn't Happen",
    body: "Not in version control? Doesn't exist. Terraform for infra, Actions for pipelines, PRs for changes.",
  },
];
