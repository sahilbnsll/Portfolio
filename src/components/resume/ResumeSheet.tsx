import careerData from "@/data/career.json";
import educationData from "@/data/education.json";
import certificationsData from "@/data/certifications.json";
import skillsData from "@/data/skills.json";
import { duration } from "@/lib/experience";
import { CONTACT_EMAIL, JOB_TITLE, LOCATION, SOCIAL_LINKS } from "@/lib/seo";
import "./resume-sheet.css";

/**
 * The résumé as a document: what the Sheet mode shows and what the browser prints. Two A4 pages,
 * set like a real résumé (see resume-sheet.css). The table around it exists for print only: its
 * header and footer rows repeat on every page and give each page its top and bottom margin, so the
 * page itself can have none, and the browser has nowhere to stamp its date and URL.
 */
export default function ResumeSheet({ summary }: { summary: string }) {
  const contacts = [
    { label: LOCATION },
    { label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
    { label: "linkedin.com/in/sahilbansal24", href: SOCIAL_LINKS.linkedin },
    { label: "github.com/sahilbnsll", href: SOCIAL_LINKS.github },
    { label: "sahilbansal.net", href: "https://www.sahilbansal.net" },
  ];

  return (
    <article className="rs" aria-label="Résumé">
      <table className="rs-frame" role="presentation">
        <thead>
          <tr>
            <td>
              <div className="rs-gap" />
            </td>
          </tr>
        </thead>
        <tfoot>
          <tr>
            <td>
              <div className="rs-gap" />
            </td>
          </tr>
        </tfoot>
        <tbody>
          <tr>
            <td>
              <header className="rs-head">
                <div>
                  <p className="rs-name">Sahil Bansal</p>
                  <p className="rs-role">{JOB_TITLE}</p>
                </div>
                <ul className="rs-contacts">
                  {contacts.map((c) => (
                    <li key={c.label}>{c.href ? <a href={c.href}>{c.label}</a> : c.label}</li>
                  ))}
                </ul>
              </header>
              <p className="rs-summary">{summary}</p>

              <section className="rs-section" aria-labelledby="rs-exp">
                <h2 id="rs-exp" className="rs-h2">
                  Experience
                </h2>
                {careerData.career.map((c) =>
                  c.positions.map((p) => {
                    const end = "end" in p ? (p.end as string) : undefined;
                    const length = duration(p.start, end);
                    return (
                      <div key={`${c.name}-${p.start}`} className="rs-job">
                        <div className="rs-job-head">
                          <h3 className="rs-job-title">
                            {p.title}
                            <span className="rs-at"> · </span>
                            <span className="rs-company">{c.name}</span>
                          </h3>
                          <p className="rs-dates">
                            {p.start} – {end ?? "Present"}
                            {length && <span className="rs-len"> ({length})</span>}
                          </p>
                        </div>
                        <ul className="rs-bullets">
                          {p.description.map((d) => (
                            <li key={d}>{d}</li>
                          ))}
                        </ul>
                      </div>
                    );
                  }),
                )}
              </section>

              <section className="rs-section" aria-labelledby="rs-skills">
                <h2 id="rs-skills" className="rs-h2">
                  Skills
                </h2>
                <dl className="rs-skills">
                  {skillsData.categories.map((c) => (
                    <div key={c.name}>
                      <dt>{c.name}</dt>
                      <dd>{c.skills.map((s) => s.name).join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <div className="rs-two">
                <section className="rs-section" aria-labelledby="rs-edu">
                  <h2 id="rs-edu" className="rs-h2">
                    Education
                  </h2>
                  {educationData.education.map((e) =>
                    e.positions.map((p) => (
                      <div key={p.title} className="rs-item">
                        <div className="rs-job-head">
                          <h3 className="rs-job-title">{p.title}</h3>
                          <p className="rs-dates">
                            {p.start} – {p.end}
                          </p>
                        </div>
                        <p className="rs-sub">{e.name}</p>
                        <p className="rs-sub">{p.description.join(" · ")}</p>
                      </div>
                    )),
                  )}
                </section>
                <section className="rs-section" aria-labelledby="rs-certs">
                  <h2 id="rs-certs" className="rs-h2">
                    Certifications
                  </h2>
                  {certificationsData.certifications.map((c) => (
                    <div key={c.name} className="rs-item">
                      <div className="rs-job-head">
                        <h3 className="rs-job-title">
                          <a href={c.credentialUrl}>{c.name}</a>
                        </h3>
                        <p className="rs-dates">{c.issueDate}</p>
                      </div>
                      <p className="rs-sub">{c.organization}</p>
                    </div>
                  ))}
                </section>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </article>
  );
}
