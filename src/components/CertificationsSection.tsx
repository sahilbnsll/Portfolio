import Image from "@/components/ui/image";
import { siAtlassian, siPostman } from "simple-icons";
import certificationsData from "@/data/certifications.json";
import { SectionHeader } from "@/components/ui/section-header";
import { Icon } from "@/components/ui/icon";

/**
 * Certification cards with a curtain reveal, adapted from a "card curtain reveal" reference.
 *
 * Each card is one link to the credential. At rest it shows the issuer, the name and the date, and
 * the credential ID. On hover or keyboard focus a panel in the theme's ink colour opens from the
 * middle of the card (see `.cert-curtain` in `globals.css`) with a line about the certification and
 * a "verify" link. It is all CSS, so the section is a server component with no client JavaScript.
 *
 * Touch screens have no hover, so there the panel is simply always open. The text in the panel is in
 * the DOM at all times (it is only clipped), so screen readers get it either way.
 */

// The issuer's own mark for each certification, and its brand colour (data, kept apart from the theme
// tokens on purpose). Postman and Atlassian come from the `simple-icons` package; AWS is not in that
// set, so its logo is the SVG the skills section already ships. Marks sit on a white plate so the dark
// AWS wordmark stays readable in dark mode.
type Mark = { accent: string } & ({ path: string } | { src: string });
const CERT_MARK: Record<string, Mark> = {
  "DevOps on AWS Specialization": { src: "/icons/tools/Aws.svg", accent: "#ff9900" },
  "Postman API Fundamentals Student Expert": { path: siPostman.path, accent: `#${siPostman.hex}` },
  "Agile with Atlassian Jira": { path: siAtlassian.path, accent: `#${siAtlassian.hex}` },
};
const FALLBACK: Mark = { path: "", accent: "#8b5cf6" };

/** "https://www.coursera.org/..." -> "coursera.org" */
const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^(www|api)\./, "");
  } catch {
    return "the issuer";
  }
};

export default function CertificationsSection() {
  return (
    <section className="flex flex-col gap-6">
      <SectionHeader title="certifications" description="Professional certifications and credentials." />

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {certificationsData.certifications.map((cert) => {
          const mark = CERT_MARK[cert.name] ?? FALLBACK;
          const { accent } = mark;
          return (
            <li key={cert.credentialId} className="flex" data-animate="scale">
              <a
                href={cert.credentialUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-slot="cert-card"
                data-spotlight
                data-tilt="6"
                className="cert-card group relative flex min-h-[18rem] w-full flex-col overflow-hidden rounded-xl border border-border/60 bg-card shadow-e1 outline-none transition-[border-color,box-shadow,transform] duration-standard ease-enter hover:border-border hover:shadow-e2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.99]"
              >
                <span aria-hidden="true" className="h-1 w-full shrink-0" style={{ backgroundColor: accent }} />

                <div className="flex flex-1 flex-col gap-4 p-5">
                  <div className="flex items-start justify-between">
                    {/* The issuer's mark; the issuer is also named in text below, so this is decorative. */}
                    <span
                      aria-hidden="true"
                      className="grid size-12 place-items-center rounded-xl bg-white p-2.5 shadow-e1 ring-1 ring-border/60"
                    >
                      {"src" in mark ? (
                        <Image src={mark.src} alt="" width={32} height={19} className="h-auto w-8" />
                      ) : mark.path ? (
                        <svg viewBox="0 0 24 24" className="size-6" fill={accent}>
                          <path d={mark.path} />
                        </svg>
                      ) : null}
                    </span>
                    <Icon
                      name="arrow_outward"
                      size={18}
                      className="text-muted-foreground transition-transform duration-standard ease-enter motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5 group-hover:text-foreground"
                    />
                  </div>

                  <div>
                    <p className="text-micro font-semibold uppercase tracking-widest text-muted-foreground">{cert.organization}</p>
                    <h3 className="mt-1.5 text-heading font-semibold text-foreground">{cert.name}</h3>
                    <p className="mt-1.5 text-caption text-muted-foreground">Issued {cert.issueDate}</p>
                  </div>
                </div>

                {/* The reveal slot: the ID at rest, the ink panel when the curtain opens. */}
                <div className="relative h-[7.25rem] shrink-0">
                  <div className="cert-idle absolute inset-0 flex flex-col justify-end gap-1 border-t border-border/50 px-5 py-4">
                    <span className="text-micro font-semibold uppercase tracking-widest text-muted-foreground">Credential ID</span>
                    <span className="break-all font-mono text-caption text-foreground">{cert.credentialId}</span>
                  </div>
                  <div className="cert-curtain absolute inset-0 flex flex-col justify-between gap-2 bg-foreground px-5 py-4 text-background">
                    <p className="text-caption leading-snug">{cert.summary}</p>
                    <span className="inline-flex items-center gap-1.5 text-caption font-semibold">
                      Verify on {hostOf(cert.credentialUrl)}
                      <Icon name="open_in_new" size={14} />
                      <span className="sr-only">(opens in a new tab)</span>
                    </span>
                  </div>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
