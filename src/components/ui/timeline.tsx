"use client";

import { useScroll, useTransform, m } from "framer-motion";
import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface TimelineEntry {
  title: string;
  badge?: string;
  subtitle?: string;
  period?: string;
  content: React.ReactNode;
}

export interface TimelineProps {
  data: TimelineEntry[];
  title?: string;
  description?: string;
  className?: string;
}

export const Timeline = ({
  data,
  title,
  description,
  className,
}: TimelineProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const updateHeight = () => {
      if (ref.current) {
        const rect = ref.current.getBoundingClientRect();
        setHeight(rect.height);
      }
    };

    updateHeight();

    if (typeof ResizeObserver !== "undefined" && ref.current) {
      const ro = new ResizeObserver(() => updateHeight());
      ro.observe(ref.current);
      return () => ro.disconnect();
    }

    window.addEventListener("resize", updateHeight);
    return () => window.removeEventListener("resize", updateHeight);
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 15%", "end 75%"],
  });

  const heightTransform = useTransform(scrollYProgress, [0, 1], [0, height]);
  const opacityTransform = useTransform(scrollYProgress, [0, 0.08], [0, 1]);

  return (
    <div
      className={cn("w-full font-sans", className)}
      ref={containerRef}
    >
      {(title || description) && (
        <div className="mb-10 max-w-4xl">
          {title && (
            <h3 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h3>
          )}
          {description && (
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          )}
        </div>
      )}

      <div ref={ref} className="relative pb-12">
        {data.map((item, index) => (
          <div
            key={index}
            data-animate
            className="flex justify-start pt-8 first:pt-2 md:gap-8 md:pt-16"
          >
            {/* Left sticky column with timeline node on the beam */}
            <div className="sticky top-24 z-20 flex self-start items-center md:w-64 md:shrink-0">
              {/* Outer beacon node ring */}
              <div className="absolute -left-[19px] flex h-10 w-10 items-center justify-center rounded-full border border-border/80 bg-background shadow-xs md:-left-[19px]">
                <div className="flex h-4 w-4 items-center justify-center rounded-full border border-primary/60 bg-primary/20">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                </div>
              </div>

              {/* Title on desktop */}
              <div className="hidden pl-10 md:block">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-text">
                  {item.title}
                </span>
                {item.subtitle && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.subtitle}
                  </p>
                )}
                {item.badge && (
                  <span className="mt-1.5 inline-block rounded-full border border-border/60 bg-secondary/80 px-2 py-0.5 font-mono text-micro text-muted-foreground">
                    {item.badge}
                  </span>
                )}
              </div>
            </div>

            {/* Right content column */}
            <div className="relative w-full pl-8 pr-2 sm:pl-10 md:pl-0">
              {/* Mobile title */}
              <div className="mb-3 block md:hidden">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-text">
                    {item.title}
                  </span>
                  {item.badge && (
                    <span className="rounded-full border border-border/60 bg-secondary/80 px-2 py-0.5 font-mono text-micro text-muted-foreground">
                      {item.badge}
                    </span>
                  )}
                </div>
                {item.subtitle && (
                  <p className="text-xs text-muted-foreground">
                    {item.subtitle}
                  </p>
                )}
              </div>

              {item.content}
            </div>
          </div>
        ))}

        {/* Animated illuminated beam track */}
        <div
          style={{
            height: height > 0 ? `${height}px` : "100%",
          }}
          className="absolute left-0 top-0 w-[2px] overflow-hidden bg-gradient-to-b from-transparent via-border/70 to-transparent [mask-image:linear-gradient(to_bottom,transparent_0%,black_5%,black_95%,transparent_100%)]"
        >
          <m.div
            style={{
              height: heightTransform,
              opacity: opacityTransform,
            }}
            className="absolute inset-x-0 top-0 w-[2px] rounded-full bg-gradient-to-t from-primary via-accent-text to-transparent shadow-[0_0_12px_hsl(var(--primary)/0.6)]"
          />
        </div>
      </div>
    </div>
  );
};
