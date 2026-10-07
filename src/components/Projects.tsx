"use client";

import data from "@/data/projects.json";
import { projectSchema } from "@/lib/schemas";
import { ProjectCard } from "./ProjectCard";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useMemo, useEffect, Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";

interface Props {
  limit?: number;
  showFilters?: boolean;
  compact?: boolean;
}

function SearchParamSync({ onCategorySelect }: { onCategorySelect: (cat: string) => void }) {
  const searchParams = useSearchParams();
  const categoryParam = searchParams?.get("category");

  useEffect(() => {
    if (categoryParam) {
      onCategorySelect(categoryParam);
    }
  }, [categoryParam, onCategorySelect]);

  return null;
}

export default function Projects({ limit, showFilters = true, compact = false }: Props) {
  const [mounted, setMounted] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Mount effect for hydration
  useEffect(() => {
    setMounted(true);
  }, []);

  const allProjects = useMemo(() => {
    let p = projectSchema.parse(data).projects;
    return limit ? p.slice(0, limit) : p;
  }, [limit]);

  const categories = useMemo(() => {
    const cats = new Set(allProjects.map((p) => (p as any).category).filter(Boolean));
    return ["All", ...Array.from(cats)];
  }, [allProjects]);

  const filteredProjects = useMemo(() => {
    if (!selectedCategory || selectedCategory === "All") {
      return allProjects;
    }
    return allProjects.filter((p) => (p as any).category === selectedCategory);
  }, [allProjects, selectedCategory]);

  const handleCategoryClick = (cat: string | null) => {
    setSelectedCategory(cat);
  };

  const handleCategoryParam = useCallback((param: string) => {
    if (categories.includes(param)) {
      setSelectedCategory(param);
    }
  }, [categories]);

  if (!mounted) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground md:text-sm">
            Filter:
          </span>
          <div className="flex flex-wrap gap-2">
            {["All", "Infrastructure & DevOps", "CI/CD", "Security", "Data & Analytics", "Automation & AI"].map((cat) => (
              <div
                key={cat}
                className="px-3 py-1.5 text-xs font-medium rounded-full border border-border bg-background text-foreground animate-pulse"
              />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-10 xl:grid-cols-2 xl:gap-10">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 rounded-lg border border-border bg-card animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const gridClasses = compact
    ? "grid grid-cols-1 gap-6 md:grid-cols-2"
    : "grid grid-cols-1 gap-10 xl:grid-cols-2 xl:gap-10";

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <SearchParamSync onCategorySelect={handleCategoryParam} />
      </Suspense>

      {/* Filter Buttons */}
      {showFilters && (
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground md:text-sm">
            Filter:
          </span>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const isActive =
                cat === "All" ? selectedCategory === null : selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => handleCategoryClick(cat === "All" ? null : cat)}
                  type="button"
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-[background-color,border-color,color,transform] duration-quick ease-enter active:scale-[0.97] ${
                    isActive
                      ? "border-primary/30 bg-accent-soft text-accent-text"
                      : "border-border bg-card text-foreground hover:border-input hover:bg-secondary"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          {/* Clear Filter Button */}
          {selectedCategory && (
            <button
              onClick={() => handleCategoryClick(null)}
              type="button"
              className="ml-auto flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1.5 text-xs text-muted-foreground transition-[background-color,border-color,color,transform] duration-quick ease-enter hover:border-input hover:text-foreground active:scale-[0.97] md:ml-0"
              title="Clear filter"
            >
              <X className="size-3" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      )}

      {/* Projects Grid */}
      <div className={gridClasses}>
        <AnimatePresence>
          {filteredProjects.length > 0 ? (
            filteredProjects.map((project, idx) => (
              <motion.div
                key={`${project.name}-${idx}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                className="group relative"
              >
                {/* Spotlight glow effect on hover */}
                <div className="pointer-events-none absolute -inset-0.5 -z-10 rounded-lg bg-gradient-to-r from-primary/0 via-primary/20 to-primary/0 opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-100" />
                <ProjectCard project={project} />
              </motion.div>
            ))
          ) : (
            <motion.div
              key="no-projects"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="col-span-full py-8 text-center text-muted-foreground"
            >
              <p className="text-sm">No projects found in this category.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
