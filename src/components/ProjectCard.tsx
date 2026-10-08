"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { getProjectSlug, type CardProject } from "@/lib/project-utils";
import Icon from "./Icon";
import ImageWithSkeleton from "./ImageWithSkeleton";
import BrowserFrame from "./BrowserFrame";
import { Icon as Glyph } from "@/components/ui/icon";

interface Props {
  project: CardProject;
}

export function ProjectCard({ project }: Props) {
  const { name, description, image, tags, category, links, summary } = project;
  const slug = getProjectSlug(project);
  // Prefer the explicit href stored in `projects.json` (most reliable) but
  // fall back to the derived slug path.
  const detailUrl = project.href?.trim() ?? (slug ? `/projects/${slug}` : null);
  const safeTags = tags ?? [];

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-e1 transition-[border-color,box-shadow] duration-standard ease-enter hover:border-input hover:shadow-e2">
      {/* Image with gradient overlay */}
      {image && (
        <BrowserFrame
          url={name.toLowerCase().replace(/\s+/g, "-").slice(0, 28)}
          className="rounded-b-none border-0 shadow-none ring-0"
        >
          <div className="relative overflow-hidden">
            <div
              className="absolute inset-0 z-10 bg-gradient-to-t from-foreground/15 via-foreground/5 to-transparent transition-opacity duration-500 group-hover:opacity-60"
            />
            <ImageWithSkeleton
              src={image}
              alt={name}
              fallbackText={`${name} preview unavailable`}
              width={960}
              height={420}
              sizes="(max-width: 1024px) 100vw, 448px"
              quality={78}
              containerClassName="h-44 w-full sm:h-48"
              className="h-44 w-full object-cover object-center transition-transform duration-500 ease-out group-hover:-translate-y-2 group-hover:scale-[1.02] sm:h-48"
            />
          </div>
        </BrowserFrame>
      )}

      {/* Content */}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-semibold text-foreground transition-colors group-hover:text-primary">
            {name}
          </h3>
          {category && (
            <Badge variant="neutral" className="shrink-0">
              {category}
            </Badge>
          )}
        </div>

        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {(summary || description)
            .replace(/\*\*/g, "")
            .replace(/\n/g, " ")}
        </p>

        {safeTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {[...safeTags]
              .sort()
              .slice(0, 5)
              .map((tag) => (
                <Badge key={tag} variant="neutral">
                  {tag}
                </Badge>
              ))}
            {safeTags.length > 5 && (
              <Badge variant="neutral">
                +{safeTags.length - 5}
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 border-t border-border/30 px-5 py-3">
        {detailUrl && (
          <Link
            href={detailUrl}
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            Case study
            <Glyph name="arrow_outward" size={14} />
          </Link>
        )}
        {links?.map((linkItem, idx) => (
          <a
            href={linkItem.href}
            key={idx}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <Icon name={linkItem.icon} className="size-3.5" />
            {linkItem.name}
          </a>
        ))}
      </div>
    </div>
  );
}
