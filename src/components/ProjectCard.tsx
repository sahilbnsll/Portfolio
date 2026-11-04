import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { getProjectSlug, type CardProject } from "@/lib/project-utils";
import Icon from "./Icon";
import ImageWithSkeleton from "./ImageWithSkeleton";
import { Icon as Glyph } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

interface Props {
  project: CardProject;
  className?: string;
}

/** How many stack tags fit on a card before "+N". */
const MAX_TAGS = 4;

/**
 * A project card, adapted from a "project card" reference: a 16:9 picture that zooms on hover, a
 * card that lifts, a title that turns to the accent colour and a call to action whose arrow
 * walks forward. What is specific to this site:
 *
 * - The whole card is one link to the case study (a stretched link on the title, so it is a single
 *   tab stop with a clear name), and the project's own links (GitHub, live site) sit above it.
 * - The picture is shown whole at 16:9. The case-study images are architecture diagrams at that
 *   ratio, which the old card cropped to a thin strip inside a fake browser frame.
 * - Category, stack tags and links come from `projects.json`, so the card shows what the project
 *   is made of, not just a title and a sentence.
 * - Lift and zoom only where there is a hover (not on a touch tap), and not under reduced motion.
 */
export function ProjectCard({ project, className }: Props) {
  const { name, description, image, imageFit, tags, category, links, summary } = project;
  const slug = getProjectSlug(project);
  // Prefer the explicit href stored in `projects.json`, fall back to the slug path.
  const detailUrl = project.href?.trim() ?? (slug ? `/projects/${slug}` : null);
  const stack = [...(tags ?? [])].sort();
  const text = (summary || description).replace(/\*\*/g, "").replace(/\n/g, " ");

  return (
    <article
      data-slot="project-card"
      data-animate="scale"
      data-spotlight
      data-tilt="4"
      className={cn(
        "group/card relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-e1 transition-[transform,border-color,box-shadow] duration-emphasized ease-out-strong has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background motion-safe:[@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:border-input [@media(hover:hover)]:hover:shadow-e3",
        className,
      )}
    >
      {/* Picture: always 16:9, so a diagram is never cropped. */}
      <div className={cn("relative aspect-video overflow-hidden border-b border-border/60", imageFit === "contain" ? "bg-white" : "bg-secondary")}>
        {image ? (
          <ImageWithSkeleton
            src={image}
            alt={`${name}: project preview`}
            fallbackText={`${name} preview unavailable`}
            width={960}
            height={540}
            sizes="(max-width: 768px) 100vw, 480px"
            quality={78}
            containerClassName="size-full"
            className={cn(imageFit === "contain" ? "size-full object-contain p-8" : "size-full object-cover object-top", "transition-transform [transition-duration:600ms] ease-out-strong motion-safe:[@media(hover:hover)]:group-hover/card:scale-[1.04]")}
          />
        ) : (
          <div className="grid size-full place-items-center text-muted-foreground">
            <Glyph name="code" size={32} />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-col gap-1.5">
          {category && (
            <p className="text-micro font-semibold uppercase tracking-widest text-muted-foreground">{category}</p>
          )}
          <h3 className="text-heading font-semibold text-foreground transition-colors duration-standard ease-enter group-hover/card:text-accent-text">
            {detailUrl ? (
              <Link
                href={detailUrl}
                // The link covers the whole card; the project's own links below sit above it.
                className="outline-none after:absolute after:inset-0 after:z-0 after:content-['']"
              >
                {name}
              </Link>
            ) : (
              name
            )}
          </h3>
        </div>

        <p className="line-clamp-3 text-small leading-relaxed text-muted-foreground">{text}</p>

        {stack.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-1 pt-1" aria-label="Stack">
            {stack.slice(0, MAX_TAGS).map((tag) => (
              <li key={tag}>
                <Badge variant="neutral">{tag}</Badge>
              </li>
            ))}
            {stack.length > MAX_TAGS && (
              <li>
                <Badge variant="neutral">+{stack.length - MAX_TAGS}</Badge>
              </li>
            )}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border/60 px-5 py-3.5">
        {detailUrl && (
          <span className="inline-flex items-center gap-1.5 text-small font-semibold text-accent-text" aria-hidden="true">
            View case study
            <Glyph
              name="arrow_forward"
              size={16}
              className="transition-transform duration-standard ease-enter motion-safe:group-hover/card:translate-x-1"
            />
          </span>
        )}
        {links && links.length > 0 && (
          <div className="relative z-10 ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
            {links.map((linkItem) => (
              <a
                key={linkItem.href}
                href={linkItem.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm text-caption text-muted-foreground transition-colors duration-quick ease-enter hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon name={linkItem.icon} className="size-3.5" />
                {linkItem.name}
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
