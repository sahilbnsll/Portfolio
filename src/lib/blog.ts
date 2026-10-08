import {
  Activity,
  Bell,
  Bot,
  Boxes,
  Cpu,
  Database,
  KeyRound,
  Layers,
  Lock,
  Mail,
  Network,
  Scaling,
  ScrollText,
  ShieldCheck,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import blogData from "@/data/blog.json";
import { getToolIcon } from "@/lib/tool-icons";
import { getBlogSlug, isExternalBlogPost } from "@/lib/blog-utils";

export type TopicId =
  | "iac"
  | "kubernetes"
  | "cicd"
  | "reliability"
  | "security"
  | "ai"
  | "observability"
  | "automation";

export type PostSource = "Medium" | "LinkedIn" | "Site";

export interface Post {
  title: string;
  description: string;
  date: string;
  topic: TopicId;
  tags: string[];
  readingTime?: number;
  source: PostSource;
  /** Icon keys: a `tool-icons.ts` key, or `lucide:Name`. First one leads the cover. */
  cover: string[];
  featured?: boolean;
  comingSoon?: boolean;
  external?: boolean;
  href?: string;
  canonicalUrl?: string;
}

export interface Topic {
  id: TopicId;
  label: string;
  /** Compact label for filter chips. */
  short: string;
  /** Hex accent, used for the cover glow and the topic dot. */
  color: string;
  icon: LucideIcon;
}

export const TOPICS: Topic[] = [
  { id: "iac", label: "Infrastructure as code", short: "IaC", color: "#7c3aed", icon: Layers },
  { id: "kubernetes", label: "Kubernetes & containers", short: "Kubernetes", color: "#2563eb", icon: Boxes },
  { id: "cicd", label: "CI/CD", short: "CI/CD", color: "#ea580c", icon: Workflow },
  { id: "reliability", label: "Databases & reliability", short: "Databases", color: "#0891b2", icon: Database },
  { id: "security", label: "Security", short: "Security", color: "#e11d48", icon: ShieldCheck },
  { id: "ai", label: "AI infrastructure", short: "AI", color: "#c026d3", icon: Cpu },
  { id: "observability", label: "Observability", short: "Observability", color: "#059669", icon: Activity },
  { id: "automation", label: "Automation", short: "Automation", color: "#d97706", icon: Bot },
];

const TOPIC_BY_ID = new Map(TOPICS.map((t) => [t.id, t]));
export const topicOf = (post: Pick<Post, "topic">): Topic => TOPIC_BY_ID.get(post.topic) ?? TOPICS[0];

const LUCIDE: Record<string, LucideIcon> = {
  Activity,
  Bell,
  Bot,
  Boxes,
  Cpu,
  Database,
  KeyRound,
  Layers,
  Lock,
  Mail,
  Network,
  Scaling,
  ScrollText,
  ShieldCheck,
  Workflow,
};

export type CoverIcon =
  | { kind: "brand"; key: string; src: string; label: string }
  | { kind: "glyph"; key: string; Icon: LucideIcon; label: string };

/** Resolve a post's cover keys into drawable icons, skipping anything unknown. */
export function coverIcons(post: Pick<Post, "cover">): CoverIcon[] {
  return (post.cover ?? []).flatMap<CoverIcon>((key) => {
    if (key.startsWith("lucide:")) {
      const name = key.slice(7);
      if (!Object.prototype.hasOwnProperty.call(LUCIDE, name)) return [];
      return [{ kind: "glyph", key, Icon: LUCIDE[name], label: name }];
    }
    const tool = getToolIcon(key);
    return tool ? [{ kind: "brand", key, src: tool.url, label: tool.name }] : [];
  });
}

/** All posts, newest first. */
export const POSTS: Post[] = ((blogData.posts ?? []) as Post[])
  .slice()
  .sort((a, b) => b.date.localeCompare(a.date));

export const BLOG_INTRO: string | undefined = blogData.intro;

export const isExternal = (post: Post): boolean => isExternalBlogPost(post);
export const slugOf = (post: Post): string | null => getBlogSlug(post);
export const hrefOf = (post: Post): string => post.href ?? "/blog";

export const featuredPost = (posts: Post[] = POSTS): Post | undefined =>
  posts.find((p) => p.featured) ?? posts[0];

/** "Jun 9, 2026". Formatted in UTC so server and browser always agree. */
export function formatDate(date: string, style: "short" | "long" = "short"): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: style === "long" ? "long" : "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const readingLabel = (post: Post): string | null =>
  post.readingTime ? `${post.readingTime} min read` : null;

export const sourceLabel = (post: Post): string =>
  post.source === "Medium" ? "Medium" : post.source === "LinkedIn" ? "From LinkedIn" : "On this site";

/** Same topic first, then shared tags, then most recent. */
export function relatedPosts(post: Post, count = 3, posts: Post[] = POSTS): Post[] {
  const tags = new Set(post.tags);
  return posts
    .filter((p) => p.title !== post.title)
    .map((p) => ({
      p,
      score: (p.topic === post.topic ? 10 : 0) + p.tags.filter((t) => tags.has(t)).length * 3,
    }))
    .sort((a, b) => b.score - a.score || b.p.date.localeCompare(a.p.date))
    .slice(0, count)
    .map((x) => x.p);
}

/** Lowercased haystack used by the index search. */
export const searchText = (post: Post): string =>
  [post.title, post.description, topicOf(post).label, ...post.tags].join(" ").toLowerCase();

export const MEDIUM_PROFILE = "https://sahilbansal24.medium.com";
