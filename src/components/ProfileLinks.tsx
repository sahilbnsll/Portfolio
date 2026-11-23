"use client";

import Image from "@/components/ui/image";
import { MessageSquareText, ShieldCheck, UserPlus } from "lucide-react";
import ContactCards, { LinkedinIcon, MediumIcon, XIcon } from "@/components/ui/contact-cards";
import socialsData from "@/data/socials.json";
import { socialSchema } from "@/lib/schemas";
import { MEDIUM_PROFILE, POSTS, formatDate, readingLabel } from "@/lib/blog";
// Type-only import keeps the server-side fetch code out of the browser bundle.
import { useContributions } from "@/contexts/ContributionsContext";
import { Icon } from "@/components/ui/icon";

// Validated at runtime, as the old Socials row did: a malformed socials.json fails loudly.
const socials = socialSchema.parse(socialsData);

const EMAIL =
  socials.socials.find((s) => s.href.startsWith("mailto:"))?.href.replace(/^mailto:/, "") ?? "connect@sahilbansal.net";
const LINKEDIN = socials.socials.find((s) => s.name === "LinkedIn")?.href ?? "https://linkedin.com/in/sahilbansal24";
const GITHUB = socials.socials.find((s) => s.name === "GitHub")?.href ?? "https://github.com/sahilbnsll";
const GITHUB_LOGIN = GITHUB.replace(/\/+$/, "").split("/").pop() ?? "sahilbnsll";
const X_URL = socials.socials.find((s) => s.name === "X")?.href ?? "https://x.com/sahilbansalll";

/*
 * Profile details as they appear on each platform (checked on the live profiles,
 * 2026-10-07). Counts that change daily (followers, claps) are deliberately left out
 * so the cards never go stale. Update these when the profiles change.
 */
const PROFILE = {
  name: "Sahil Bansal",
  pronouns: "He/Him",
  github: { bio: "DevOps Engineer" },
  linkedin: {
    headline:
      "Immediate Joiner | Cloud Platform Engineer | AWS, Terraform, Kubernetes | FinOps & Platform Engineering | Data Infra & Self-Service IDPs",
    location: "Gurugram, Haryana, India",
    connections: "500+ connections",
  },
  x: {
    handle: "@sahilbansalll",
    bio: "DevOps & Cloud Infrastructure Engineer. Building reliable cloud systems with AWS, Terraform, Kubernetes & automation.",
  },
  medium: {
    bio: "Building infrastructure, automating boring things, and occasionally writing about tech, cloud, backend systems & life.",
  },
};

const MEDIUM_POSTS = POSTS.filter((p) => p.source === "Medium");
const LATEST_MEDIUM = MEDIUM_POSTS[0];
const LINKEDIN_BLUE = "#0A66C2";

function Avatar({ size, className }: { size: number; className?: string }) {
  return (
    <Image
      src="/img/avatar.jpg"
      alt=""
      width={size * 2}
      height={size * 2}
      sizes={`${size}px`}
      className={className}
      style={{ width: size, height: size }}
    />
  );
}

function LinkedInCard() {
  const p = PROFILE.linkedin;
  return (
    // Mirrors the LinkedIn profile top card. The whole card opens the profile.
    <a href={LINKEDIN} target="_blank" rel="me noopener noreferrer" tabIndex={-1} className="block w-80">
      <div
        className="h-[4.5rem]"
        style={{ background: `linear-gradient(120deg, #1d2226 0%, #2c3a4a 55%, ${LINKEDIN_BLUE} 140%)` }}
      />
      <div className="px-4 pb-4">
        <div className="-mt-10 w-fit rounded-full bg-popover p-[3px]">
          <Avatar size={76} className="rounded-full object-cover" />
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="text-section-heading font-semibold leading-tight text-foreground">{PROFILE.name}</span>
          <ShieldCheck className="size-4 text-muted-foreground" aria-hidden="true" />
          <span className="text-xs text-muted-foreground">{PROFILE.pronouns}</span>
        </div>
        <p className="mt-1 line-clamp-2 text-small leading-snug text-foreground/85">{p.headline}</p>
        <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
          <Icon name="location_on" size={12} />
          {p.location}
        </p>
        <p className="mt-1 text-xs font-semibold text-[#0A66C2] dark:text-[#71b7fb]">{p.connections}</p>

        <div className="mt-3 flex gap-2">
          <span className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0A66C2] text-small font-semibold text-white">
            <UserPlus className="size-3.5" aria-hidden="true" />
            Connect
          </span>
          <span className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#0A66C2] text-small font-semibold text-[#0A66C2] dark:border-[#71b7fb] dark:text-[#71b7fb]">
            <MessageSquareText className="size-3.5" aria-hidden="true" />
            Message
          </span>
        </div>

      </div>
    </a>
  );
}

function MediumCard() {
  const reading = LATEST_MEDIUM ? readingLabel(LATEST_MEDIUM) : null;
  return (
    // Mirrors Medium's author hovercard. The whole card opens the profile.
    <a href={MEDIUM_PROFILE} target="_blank" rel="me noopener noreferrer" tabIndex={-1} className="flex w-80 flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar size={44} className="shrink-0 rounded-full object-cover" />
          <div className="flex flex-col">
            <span className="font-semibold leading-tight text-foreground">
              {PROFILE.name} <span className="text-xs font-normal text-muted-foreground">he/him</span>
            </span>
            <span className="text-small text-muted-foreground">
              {MEDIUM_POSTS.length} {MEDIUM_POSTS.length === 1 ? "story" : "stories"} on Medium
            </span>
          </div>
        </div>
        <span className="inline-flex h-8 shrink-0 items-center rounded-full bg-[#1a8917] px-3.5 text-small font-medium text-white">
          Follow
        </span>
      </div>
      <p className="mt-3 text-small leading-relaxed text-foreground/85">{PROFILE.medium.bio}</p>

      {LATEST_MEDIUM && (
        <div className="mt-4 border-t border-border/70 pt-3">
          <p className="text-micro font-medium text-muted-foreground">Latest story</p>
          <p className="mt-1 line-clamp-2 text-body font-bold leading-snug tracking-[-0.01em] text-foreground">
            {LATEST_MEDIUM.title}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {reading && <span>{reading}</span>}
            {reading && <span aria-hidden="true"> · </span>}
            <time dateTime={LATEST_MEDIUM.date}>{formatDate(LATEST_MEDIUM.date)}</time>
          </p>
        </div>
      )}
    </a>
  );
}

function XCard() {
  return (
    // Mirrors X's author hovercard. The whole card opens the profile.
    <a href={X_URL} target="_blank" rel="me noopener noreferrer" tabIndex={-1} className="flex w-80 flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar size={44} className="shrink-0 rounded-full object-cover" />
          <div className="flex flex-col">
            <span className="font-semibold leading-tight text-foreground">{PROFILE.name}</span>
            <span className="text-small text-muted-foreground">{PROFILE.x.handle}</span>
          </div>
        </div>
        <span className="inline-flex h-8 shrink-0 items-center rounded-full bg-foreground px-3.5 text-small font-semibold text-background">
          Follow
        </span>
      </div>
      <p className="mt-3 text-small leading-relaxed text-foreground/85">{PROFILE.x.bio}</p>
    </a>
  );
}

/**
 * The hero's contact row: copy email in place, then GitHub (a year of real
 * contributions), LinkedIn, X and Medium, each with a preview card styled like
 * that platform's own profile card.
 */
export default function ProfileLinks() {
  const contributions = useContributions();
  return (
    <ContactCards
      email={EMAIL}
      locale="en-US"
      github={{
        username: contributions?.login ?? GITHUB_LOGIN,
        url: GITHUB,
        name: PROFILE.name,
        bio: PROFILE.github.bio,
        days: contributions?.days,
        total: contributions?.total,
        avatar: <Avatar size={48} className="shrink-0 rounded-full object-cover ring-1 ring-border" />,
      }}
      links={[
        { label: "LinkedIn", href: LINKEDIN, icon: <LinkedinIcon />, card: <LinkedInCard /> },
        { label: "X", href: X_URL, icon: <XIcon />, card: <XCard /> },
        { label: "Medium", href: MEDIUM_PROFILE, icon: <MediumIcon />, card: <MediumCard /> },
      ]}
    />
  );
}
