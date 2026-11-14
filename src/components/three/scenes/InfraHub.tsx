"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Scene3D } from "@/components/three/Scene3D";
import { cn } from "@/lib/utils";

/**
 * The control plane: an isometric 3D board with a glowing hub in the middle and the tools Sahil
 * runs production on around it, each wired to the hub by a pipe that carries packets of light.
 * The shared scene canvas does not take the pointer, so the chips under the board drive it:
 * choosing a tool lights its block and its pipe and says what it does. Without WebGL (and in the
 * server HTML) the same chips and descriptions are the whole section.
 */

// three.js and the scene load in their own chunk, only once the board is near the screen.
const HubScene = dynamic(() => import("./InfraHubScene"), { ssr: false });

type Tool = { id: string; name: string; short: string; role: string; detail: string };

export const HUB_TOOLS: Tool[] = [
  { id: "aws", short: "AWS", name: "AWS", role: "Cloud", detail: "EKS, ECS on Fargate, RDS and S3, multi-AZ, run on a 40% smaller bill." },
  { id: "k8s", short: "K8s", name: "Kubernetes", role: "Orchestration", detail: "EKS clusters with Karpenter autoscaling and Helm-packaged services." },
  { id: "tf", short: "TF", name: "Terraform", role: "Infrastructure as code", detail: "Every environment declared, reviewed and planned before it changes." },
  { id: "argocd", short: "Argo", name: "ArgoCD", role: "GitOps", detail: "Git is the source of truth; clusters converge on it by themselves." },
  { id: "gha", short: "GHA", name: "GitHub Actions", role: "CI/CD", detail: "Pipelines with security gates that took deploys from 15 to 6 minutes." },
  { id: "docker", short: "Docker", name: "Docker", role: "Packaging", detail: "Small multi-stage images, scanned before they ship." },
  { id: "prom", short: "Prom", name: "Prometheus", role: "Metrics", detail: "Alerts on symptoms users feel, routed to the people who can fix them." },
  { id: "grafana", short: "Grafana", name: "Grafana", role: "Observability", detail: "Dashboards that answer “is it healthy?” at a glance." },
];

const N = HUB_TOOLS.length;

export default function InfraHub({ className }: { className?: string }) {
  const [active, setActive] = React.useState(0);
  const tool = HUB_TOOLS[active];

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div
        className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/40"
        style={{ backgroundImage: "radial-gradient(ellipse 60% 55% at 50% 45%, hsl(var(--primary) / 0.1), transparent 70%)" }}
      >
        {/* HUD corner labels, the instrument-panel edge of the scene */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-4 top-3 z-10 flex justify-between font-mono text-micro uppercase tracking-widest text-muted-foreground">
          <span>control-plane / prod</span>
          <span className="inline-flex items-center gap-1.5 text-accent-text">
            <span className="size-1.5 rounded-full bg-primary" />
            {N} services healthy
          </span>
        </div>
        <Scene3D
          label="Control plane in 3D: a hub in the middle wired to AWS, Kubernetes, Terraform, ArgoCD, GitHub Actions, Docker, Prometheus and Grafana."
          className="h-[22rem] w-full sm:h-[28rem]"
          fallback={<HubFallback active={active} />}
        >
          <HubScene active={active} />
        </Scene3D>
      </div>

      {/* The chips drive the scene and carry the content for every visitor and for search engines. */}
      <div role="tablist" aria-label="Tools on the control plane" className="flex flex-wrap gap-1.5">
        {HUB_TOOLS.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={i === active}
            onClick={() => setActive(i)}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-small font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              i === active
                ? "border-primary/50 bg-accent-soft text-accent-text"
                : "border-border/70 bg-card/60 text-foreground/75 hover:border-foreground/25 hover:text-foreground",
            )}
          >
            <span className="font-mono text-micro tabular-nums text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
            {t.name}
          </button>
        ))}
      </div>
      <p role="tabpanel" aria-live="polite" className="min-h-[3rem] text-sm leading-relaxed text-muted-foreground">
        <span className="font-mono text-micro uppercase tracking-widest text-accent-text">{tool.role}</span>
        <span className="mx-2 text-border">/</span>
        <span className="font-semibold text-foreground">{tool.name}.</span> {tool.detail}
      </p>
    </div>
  );
}

/** The 2D board: the hub and the tool ring as plain HTML, for devices without WebGL. */
function HubFallback({ active }: { active: number }) {
  return (
    <div className="flex h-full w-full items-center justify-center p-8">
      <div className="relative size-64 sm:size-72">
        <div className="absolute left-1/2 top-1/2 flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl border border-primary/40 bg-accent-soft font-mono text-micro uppercase tracking-widest text-accent-text shadow-e2">
          hub
        </div>
        {HUB_TOOLS.map((t, i) => {
          const a = (i / N) * Math.PI * 2 - Math.PI / 2;
          return (
            <span
              key={t.id}
              className={cn(
                "absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md border px-2 py-1 text-micro font-medium",
                i === active ? "border-primary/50 bg-popover text-foreground" : "border-border/70 bg-card text-muted-foreground",
              )}
              style={{ left: `${50 + Math.cos(a) * 46}%`, top: `${50 + Math.sin(a) * 46}%` }}
            >
              {t.name}
            </span>
          );
        })}
      </div>
    </div>
  );
}

