import {
  BookOpen,
  ExternalLink,
  FileText,
  Github,
  Globe,
  Linkedin,
  Mail,
  PlayCircle,
  Twitter,
  Youtube,
  type LucideIcon,
} from "lucide-react";

/**
 * The icons a data file (projects.json links, socials) may name. An explicit list, not
 * `import * from "lucide-react"`: the wildcard pulled every icon in the library (over 500 KB of
 * JavaScript) into the pages that show project cards. Add a name here to make it available.
 */
export const DATA_ICONS: Record<string, LucideIcon> = {
  BookOpen,
  ExternalLink,
  FileText,
  Github,
  Globe,
  Linkedin,
  Mail,
  PlayCircle,
  Twitter,
  Youtube,
};

export function toPascalCase(str: string): string {
  return str
    .replace(/[-_]([a-z0-9])/gi, (_, c) => c.toUpperCase())
    .replace(/^[a-z]/, (c) => c.toUpperCase());
}

export function resolveIconName(name: string): string | null {
  if (!name) return null;
  const aliasMap: Record<string, string> = {
    externalLink: "ExternalLink",
    "external-link": "ExternalLink",
  };
  const resolved = aliasMap[name] || toPascalCase(name);
  return resolved in DATA_ICONS ? resolved : null;
}

export function isSupportedIconName(name: string): boolean {
  return resolveIconName(name) !== null;
}
