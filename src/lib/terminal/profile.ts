import { CONTACT_EMAIL, SOCIAL_LINKS } from "@/lib/seo";
import { ORGS } from "./data";
import { CAL_URL } from "./content";
import { out, row, section, tip } from "./lines";
import type { TLine } from "./types";

/** The identity blocks behind `whoami`, `about.md`, `contact`, `contact.md`, `stats`. */

const strip = (url: string) => url.replace(/^https?:\/\//, "");

export function profileLines(): TLine[] {
  const org = ORGS[0];
  const role = org?.positions[0];
  return [
    ...section("whoami", [
      "Sahil Bansal — DevOps & Cloud Infrastructure Engineer",
      "AWS · Terraform · Kubernetes (EKS) · GitOps · Observability · FinOps",
      ...(org && role
        ? [
            role.end
              ? `Most recently: ${role.title} at ${org.name} (${role.start} – ${role.end})`
              : `Currently: ${role.title} at ${org.name} (since ${role.start})`,
          ]
        : []),
      "Based in Gurugram, Haryana, India",
      "Open to new opportunities: a team with a strong culture where I can keep growing",
    ]),
    tip("Try `stats` for outcomes, `neofetch` for this site's stack, or `contact` to get in touch."),
  ];
}

export function contactLines(): TLine[] {
  return [
    ...section("Contact", [
      row("Email", CONTACT_EMAIL, "key"),
      row("Call", `15-min chat → ${strip(CAL_URL)}`, "key"),
      row("LinkedIn", strip(SOCIAL_LINKS.linkedin), "key"),
      row("X", strip(SOCIAL_LINKS.x), "key"),
      row("GitHub", strip(SOCIAL_LINKS.github), "key"),
      row("Medium", strip(SOCIAL_LINKS.medium), "key"),
    ]),
    tip("`open contact` has the message form and the booking calendar."),
  ];
}

export function statsLines(): TLine[] {
  return section("Impact Highlights", [
    "- 99.99% platform availability (500+ merchants across 100+ suppliers)",
    "- 40% AWS cost reduction (~$40k/year)",
    "- 40% lower MTTR after the ClickOps → Terraform migration",
    "- ~30% faster deployments (rebuilt GitHub Actions pipelines)",
    "- 0-downtime Auth0 migration for 1,000+ users",
    "- Real-time ELT (Dagster, DLT, ClickHouse): minutes → ms",
  ]);
}
