import LegalPage from "@/components/legal/LegalPage";
import { metadataFor } from "@/lib/seo-pages";
import { CONTACT_EMAIL } from "@/lib/seo";

export const metadata = metadataFor("cookies");

const STORAGE = [
  { name: "theme", where: "Local storage", purpose: "Remembers light or dark mode if you pick one.", kept: "Until you clear it" },
  { name: "theme-cord-used", where: "Local storage", purpose: "Stops the theme switch's pull cord swaying as a hint once you've used it.", kept: "Until you clear it" },
  { name: "eh-seen", where: "Local storage", purpose: "The time of your last visit, so the home page's opening plays only if you haven't been here for a week.", kept: "Until you clear it (updated each visit)" },
  { name: "mode-hint", where: "Local storage", purpose: "Remembers that you have seen the note about recruiter mode, so it shows once.", kept: "Until you clear it" },
  { name: "sfx", where: "Local storage", purpose: "Remembers whether you turned the sound effects on or off.", kept: "Until you clear it" },
  { name: "aws-savings", where: "Local storage", purpose: "Your numbers in the AWS savings estimator, so they're still there when you come back.", kept: "Until you clear it" },
  { name: "on-call-best", where: "Local storage", purpose: "Your best result in the on-call game.", kept: "Until you clear it" },
  { name: "stamps", where: "Local storage", purpose: "Which case studies, essays and tools you've finished, for your collector's card.", kept: "Until you clear it, or start a new card" },
  { name: "wall-hearts", where: "Local storage", purpose: "Which panels on the wall you gave a heart, so each gets one from you.", kept: "Until you clear it" },
  { name: "helped", where: "Local storage", purpose: "Which pages you said helped, so each counts you once.", kept: "Until you clear it" },
  { name: "savings-note", where: "Session storage", purpose: "Carries your savings plan, or the start of a letter from the job match, to the contact page when you choose to write to me.", kept: "Until the letter opens" },
  { name: "eh-splash", where: "Session storage", purpose: "Plays the opening animation only once per visit.", kept: "Until you close the tab" },
  { name: "ink:<page>", where: "Session storage", purpose: "One per page you open, so a page's panels ink in only the first time you see it.", kept: "Until you close the tab" },
  { name: "chat-v2", where: "Session storage", purpose: "Keeps your conversation with the assistant when you change page.", kept: "Until you close the tab" },
  { name: "Terminal history", where: "Memory", purpose: "Lets you press ↑ for earlier commands in the site terminal.", kept: "Until you reload" },
];

export default function CookiesPage() {
  return (
    <LegalPage
      path="/cookies"
      eyebrow="Cookies"
      title="Cookie policy"
      updated="24 December 2026"
      summary={
        <p>
          This site sets no cookies of its own, and no tracking or advertising cookies from anyone else. That&apos;s why there is no cookie
          banner. It keeps a few small, functional settings in your browser, listed below.
        </p>
      }
    >
      <h2>What is stored in your browser</h2>
      <p>These are strictly functional. None of them identify you or are sent to a server.</p>
      <div className="not-prose overflow-x-auto" tabIndex={0} role="region" aria-label="What is stored, table">
        <table className="!table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Where</th>
              <th scope="col">Why</th>
              <th scope="col">How long</th>
            </tr>
          </thead>
          <tbody>
            {STORAGE.map((s) => (
              <tr key={s.name}>
                <th scope="row" className="font-mono text-xs font-medium">
                  {s.name}
                </th>
                <td>{s.where}</td>
                <td>{s.purpose}</td>
                <td>{s.kept}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Analytics</h2>
      <p>
        Vercel Web Analytics and Speed Insights measure page views and loading times without cookies and without identifying you. The
        reader count in the header shows Vercel&apos;s totals for the whole site and stores nothing in your browser. See the{" "}
        <a href="/privacy">privacy policy</a> for details.
      </p>

      <h2>Other sites</h2>
      <p>
        When you follow a link to LinkedIn, GitHub, X, Medium or Cal.com, those sites may set their own cookies under their own policies. The
        one exception on this site is the booking calendar: it is Cal.com&apos;s own page, and it loads only when you press &ldquo;Book a
        15-min call&rdquo;. From then on Cal.com may set its own cookies inside it. Nothing else here embeds another site&apos;s widgets.
      </p>

      <h2>Clearing it</h2>
      <p>
        You can remove everything above from your browser settings, under site data for sahilbansal.net. The site keeps working; it just forgets
        your theme choice. Questions: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
