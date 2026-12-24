import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Image from "@/components/ui/image";
import { cn } from "@/lib/utils";

type TeamMemberCardProps = {
  position?: "left" | "right";
  jobPosition: string;
  firstName: string;
  lastName: string;
  imageUrl: string;
  imageAlt: string;
  description: string;
  href: string;
  /** what the arrow does, for screen readers */
  linkLabel: string;
  children?: React.ReactNode;
  className?: string;
};

/**
 * A person: portrait on one side, their name set large across its edge, an arrow to their page.
 * After "Team Member Card" by Emerald UI (MIT, via @Shatlyk1011 on 21st.dev). Redrawn for this site,
 * it works on a phone, the arrow is a real link, and it needs no animation library.
 */
export default function TeamMemberCard({
  position = "left",
  jobPosition,
  firstName,
  lastName,
  imageUrl,
  imageAlt,
  description,
  href,
  linkLabel,
  children,
  className,
}: TeamMemberCardProps) {
  const right = position === "right";
  return (
    <div className={cn("group/card flex items-center", right && "flex-row-reverse", className)}>
      <div className="relative aspect-[3/4] w-[42%] max-w-[17rem] shrink-0 self-start overflow-hidden border-[3px] border-frame bg-panel sm:self-center">
        <Image
          src={imageUrl}
          alt={imageAlt}
          fill
          sizes="(min-width: 640px) 17rem, 42vw"
          className="manga-photo object-cover transition-transform duration-700 ease-out group-hover/card:scale-[1.04] motion-reduce:transition-none"
        />
      </div>
      <div className={cn("relative z-[1] min-w-0 flex-1", right ? "-mr-6 text-right sm:-mr-10" : "-ml-6 sm:-ml-10")}>
        <p
          className={cn(
            "display w-fit border-[3px] border-frame bg-paper px-4 py-2.5 text-[clamp(1.75rem,6vw,3.25rem)] leading-[1.02] sm:px-6 sm:py-4",
            right && "ml-auto",
          )}
        >
          {firstName}
          <br />
          <span className="italic text-accent">{lastName}</span>
        </p>
        <div className={cn("mt-5 pl-10 sm:mt-7 sm:pl-16", right && "pl-0 pr-10 sm:pl-0 sm:pr-16")}>
          <p className="font-semibold">{jobPosition}</p>
          <p className="mt-2 max-w-md leading-relaxed text-ink-2 max-sm:text-[0.95rem]">{description}</p>
          <div className={cn("mt-5 flex flex-wrap items-center gap-4", right && "justify-end")}>
            <Link
              href={href}
              aria-label={linkLabel}
              className="group/go grid size-14 shrink-0 place-items-center rounded-full border-2 border-frame transition-colors hover:bg-ink hover:text-paper sm:size-16"
            >
              <ArrowRight
                aria-hidden
                className={cn(
                  "size-5 transition-transform duration-300 motion-reduce:transition-none",
                  right ? "rotate-180 group-hover/go:rotate-[225deg]" : "group-hover/go:-rotate-45",
                )}
              />
            </Link>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
