"use client";

import { m } from "framer-motion";
import { DollarSign, Zap, Users, Shield } from "lucide-react";
import AnimatedNumber from "./AnimatedNumber";
import { ARRIVE, ARRIVED, ARRIVE_TRANSITION } from "@/lib/motion";

const stats = [
  {
    icon: DollarSign,
    value: 40,
    suffix: "k+",
    description: "AWS cost savings optimized",
  },
  {
    icon: Zap,
    value: 40,
    suffix: "%",
    description: "Faster deployments",
  },
  {
    icon: Users,
    value: 500,
    suffix: "+",
    description: "Users & merchants served",
  },
  {
    icon: Shield,
    value: 99.99,
    decimals: 2,
    suffix: "%",
    description: "Uptime achieved",
  },
];

export default function StatsOverview() {
  return (
    <m.section
      id="stats"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-50px" }}
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: { staggerChildren: 0.03 },
        },
      }}
      className="scroll-mt-28 grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-4"
    >
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <m.div
            key={index}
            variants={{
              hidden: ARRIVE,
              visible: { ...ARRIVED, transition: ARRIVE_TRANSITION },
            }}
            className="group relative flex flex-col gap-1.5 overflow-hidden rounded-xl border border-border bg-card p-3 shadow-e1 transition-[border-color,box-shadow] duration-standard ease-enter hover:border-input hover:shadow-e2 xs:p-3.5"
          >
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-secondary p-1.5">
                <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
              </div>
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight xs:text-2xl sm:text-3xl">
                <AnimatedNumber
                  target={stat.value}
                  decimals={stat.decimals || 0}
                  suffix={stat.suffix}
                />
              </span>
            </div>
            <p className="text-micro text-muted-foreground sm:text-caption">
              {stat.description}
            </p>
          </m.div>
        );
      })}
    </m.section>
  );
}
