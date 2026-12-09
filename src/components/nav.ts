/** The site's main navigation, shared by the header, the hero's own nav bar and the footer. */
export const NAV = [
  { label: "Work", href: "/projects" },
  { label: "Writing", href: "/blog" },
  { label: "Résumé", href: "/resume" },
  { label: "About", href: "/about" },
] as const;

export const CONTACT_LINK = { label: "Contact", href: "/contact" } as const;
