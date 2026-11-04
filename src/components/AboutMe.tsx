import type { ReactNode } from "react";
import { Shield, Target, TrendingUp, Users, Zap, type LucideIcon } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { cn } from "@/lib/utils";
import { LoopVisual, PipelineVisual, QuietVisual, TrafficVisual, UptimeVisual } from "@/components/about/Visuals";

/**
 * "why devops?": five cards in a bento grid, adapted from a "features-8" layout. A server
 * component: static markup, no client JavaScript. The section arrives through the `Reveal` the
 * home page wraps it in, so it does not animate itself, and the background is two static
 * gradients (no blurred, animated blobs).
 *
 * Every card has the same anatomy: a picture zone of fixed height (so the titles line up across a
 * row), a chip, a title and the text, all left-aligned.
 */

function Chip({ icon: Glyph, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-micro font-medium text-accent-text">
      <Glyph className="size-3" aria-hidden="true" />
      {children}
    </span>
  );
}

function AboutCard({
  chip,
  title,
  visual,
  className,
  children,
}: {
  chip: { icon: LucideIcon; label: string };
  title: string;
  visual: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article
      data-slot="about-card"
      data-animate
      data-spotlight
      data-tilt="2.5"
      className={cn(
        "group/card flex flex-col rounded-xl border border-border bg-card p-5 shadow-e1 transition-[border-color,box-shadow] duration-standard ease-enter hover:border-primary/40 hover:shadow-e2",
        className,
      )}
    >
      <div className="flex h-32 items-center justify-center">{visual}</div>
      <div className="mt-5 flex flex-1 flex-col items-start gap-2">
        <Chip icon={chip.icon}>{chip.label}</Chip>
        <h3 className="text-heading font-semibold text-foreground">{title}</h3>
        <p className="text-small leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </article>
  );
}

export default function AboutMe() {
  return (
    <section className="relative flex scroll-mt-28 flex-col gap-6 overflow-hidden rounded-lg border border-border/50 bg-gradient-to-br from-card/80 to-card/60 p-4 sm:p-6">
      {/* A soft wash of colour in two corners: static, so nothing repaints while scrolling. */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-[28rem] bg-[radial-gradient(closest-side,hsl(var(--primary)/0.07),transparent)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-24 size-[28rem] bg-[radial-gradient(closest-side,hsl(var(--accent-text)/0.06),transparent)]" />

      <SectionHeader className="relative z-10" title="why devops?" description="My journey, philosophy, and what drives me" />

      <div className="relative z-10 grid grid-cols-6 gap-3 sm:gap-4">
        <AboutCard
          className="col-span-6 sm:col-span-3 lg:col-span-2"
          chip={{ icon: Zap, label: "My Journey" }}
          title="Frictionless Deployments"
          visual={<UptimeVisual />}
        >
          I fell in love with DevOps when I realized deployments were the invisible bottleneck. Teams shipped code, but getting it to
          production safely and reliably was where the real problem lived. I became obsessed with removing that friction&mdash;building
          systems where infrastructure gets out of the way so engineers focus on shipping.
        </AboutCard>

        <AboutCard
          className="col-span-6 sm:col-span-3 lg:col-span-2"
          chip={{ icon: Target, label: "My Philosophy" }}
          title="Boring Infrastructure"
          visual={<QuietVisual />}
        >
          I believe infrastructure should be boring. Not in a boring-as-in-uninteresting way, but in a boring-as-in-it-just-works way. No
          surprises at 3am. No manual firefighting. Systems designed with reliability and automation at the core.
        </AboutCard>

        <AboutCard
          className="col-span-6 sm:col-span-6 lg:col-span-2"
          chip={{ icon: TrendingUp, label: "Velocity & Flow" }}
          title="Faster Than Light"
          visual={<LoopVisual />}
        >
          Sub-minute feedback loops, automated canary deployments, and reproducible artifacts. Scaling happens invisibly, and telemetry
          tells the story of what&apos;s happening before it becomes a problem.
        </AboutCard>

        <AboutCard
          className="col-span-6 lg:col-span-3"
          chip={{ icon: Shield, label: "What I Value" }}
          title="Reliability at Scale"
          visual={<TrafficVisual />}
        >
          I&apos;m passionate about infrastructure that&apos;s reproducible, observable, and cost-conscious. I love solving problems that
          have scale (500+ users, millions of requests) where resilience under pressure matters.
        </AboutCard>

        <AboutCard
          className="col-span-6 lg:col-span-3"
          chip={{ icon: Users, label: "Platform Culture" }}
          title="Operational Excellence"
          visual={<PipelineVisual />}
        >
          I value teams that care about operational excellence and aren&apos;t afraid to question &quot;the way we&apos;ve always done
          it.&quot; Building transparent, automated pipelines where engineers ship with confidence and shared ownership.
        </AboutCard>
      </div>
    </section>
  );
}
