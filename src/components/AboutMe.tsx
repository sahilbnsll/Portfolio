"use client";

import { motion } from "framer-motion";
import { Zap, Target, TrendingUp } from "lucide-react";

export default function AboutMe() {
  const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5 }
  };

  const iconVariants = {
    initial: { scale: 0, rotate: -180 },
    animate: { scale: 1, rotate: 0, transition: { type: "spring" as const, stiffness: 100, damping: 15 } },
    hover: { scale: 1.1, rotate: 5 }
  };

  return (
    <motion.section
      initial="initial"
      whileInView="animate"
      viewport={{ once: true, margin: "-100px" }}
      variants={fadeInUp}
      className="relative scroll-mt-28 flex flex-col gap-4 overflow-hidden rounded-lg border border-border/50 bg-gradient-to-br from-card/80 to-card/60 p-4 sm:gap-6 sm:p-6"
    >
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* CSS transform drift on their own layers: the blur is rasterised once and only moved. */}
        <div
          className="absolute top-0 right-0 h-96 w-96 rounded-full bg-accent/5 blur-3xl [will-change:transform]"
          style={{ animation: "blob-drift-a 8s ease-in-out infinite" }}
        />
        <div
          className="absolute bottom-0 left-0 h-96 w-96 rounded-full bg-primary/5 blur-3xl [will-change:transform]"
          style={{ animation: "blob-drift-b 10s ease-in-out 1s infinite" }}
        />
      </div>

      {/* Header */}
      <div className="relative z-10 flex flex-col gap-2.5">
        <h2 className="title text-2xl sm:text-3xl">why devops?</h2>
        <p className="text-sm text-muted-foreground sm:text-base">
          My journey, philosophy, and what drives me
        </p>
      </div>

      {/* Content Cards */}
      <div className="relative z-10 flex flex-col gap-3 text-sm leading-relaxed text-foreground/90 sm:gap-4 sm:text-base">
        <motion.div 
          className="group/card rounded-xl border border-border bg-card p-4 transition-[border-color,box-shadow] [transition-duration:var(--d3)] [transition-timing-function:var(--ease)] hover:border-input hover:shadow-e2"
        >
          {/* The card stays put (stable hover target); its content glides right on hover. */}
          <div className="flex gap-3 transition-transform [transition-duration:var(--d3)] [transition-timing-function:var(--ease)] group-hover/card:translate-x-1.5 sm:gap-4">
          <motion.div variants={iconVariants} className="flex-shrink-0">
            <Zap className="size-6 text-amber-500" />
          </motion.div>
          <div className="flex flex-col gap-2 flex-1">
            <h3 className="font-semibold text-foreground">My Journey</h3>
            <p>
              I fell in love with DevOps when I realized deployments were the invisible bottleneck. Teams shipped code, but getting it to production safely and reliably? That&apos;s where the real problem lived. I became obsessed with removing that friction—building systems where infrastructure gets out of the way so engineers can focus on shipping.
            </p>
          </div>
          </div>
        </motion.div>

        <motion.div 
          className="group/card rounded-xl border border-border bg-card p-4 transition-[border-color,box-shadow] [transition-duration:var(--d3)] [transition-timing-function:var(--ease)] hover:border-input hover:shadow-e2"
        >
          {/* The card stays put (stable hover target); its content glides right on hover. */}
          <div className="flex gap-3 transition-transform [transition-duration:var(--d3)] [transition-timing-function:var(--ease)] group-hover/card:translate-x-1.5 sm:gap-4">
          <motion.div variants={iconVariants} className="flex-shrink-0">
            <Target className="size-6 text-primary" />
          </motion.div>
          <div className="flex flex-col gap-2 flex-1">
            <h3 className="font-semibold text-foreground">My Philosophy</h3>
            <p>
              I believe infrastructure should be boring. Not in a boring-as-in-uninteresting way, but in a boring-as-in-it-just-works way. No surprises at 3am. No manual firefighting. I design systems with reliability and automation at the core, where scaling happens invisibly and observability tells the story of what&apos;s happening before it becomes a problem.
            </p>
          </div>
          </div>
        </motion.div>

        <motion.div 
          className="group/card rounded-xl border border-border bg-card p-4 transition-[border-color,box-shadow] [transition-duration:var(--d3)] [transition-timing-function:var(--ease)] hover:border-input hover:shadow-e2"
        >
          {/* The card stays put (stable hover target); its content glides right on hover. */}
          <div className="flex gap-3 transition-transform [transition-duration:var(--d3)] [transition-timing-function:var(--ease)] group-hover/card:translate-x-1.5 sm:gap-4">
          <motion.div variants={iconVariants} className="flex-shrink-0">
            <TrendingUp className="size-6 text-green-500" />
          </motion.div>
          <div className="flex flex-col gap-2 flex-1">
            <h3 className="font-semibold text-foreground">What I Value</h3>
            <p>
              I&apos;m passionate about infrastructure that&apos;s reproducible, observable, and cost-conscious. I love solving problems that have scale (500+ users, millions of requests). I value teams that care about operational excellence and aren&apos;t afraid to question &quot;the way we&apos;ve always done it.&quot; Give me a problem where reliability matters, and I&apos;ll obsess over getting it right.
            </p>
          </div>
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
}
