import LegalPage from "@/components/legal/LegalPage";
import { metadataFor } from "@/lib/seo-pages";
import { CONTACT_EMAIL } from "@/lib/seo";

export const metadata = metadataFor("privacy");

const KEPT = [
  ["Letters", "Formspree, then my email", "While the conversation is useful, or until you ask"],
  ["Calls you book", "Cal.com and my calendar", "Until you ask, or by Cal.com's own rules"],
  ["Chat messages", "Your browser; the AI provider while it answers", "Until you close the tab; the provider's own rules"],
  ["Questions you pass on", "Supabase", "Up to 90 days"],
  ["Drawings, and the name you signed", "Supabase", "Until taken down; ask any time"],
  ["Daily totals, hearts and thanks", "Supabase", "Kept; there is nobody in them"],
  ["Page views and speed", "Vercel", "By Vercel's own rules"],
] as const;

export default function PrivacyPage() {
  return (
    <LegalPage
      path="/privacy"
      eyebrow="Privacy"
      title="Privacy policy"
      updated="24 December 2026"
      summary={
        <ul className="list-disc space-y-2 pl-5">
          <li>No accounts, no ads, and no tracking or advertising cookies.</li>
          <li>The contact form sends your name, email and message to me through Formspree, only so I can reply.</li>
          <li>Chat messages go to an AI provider to generate the answer. This site stores none of them unless you press the button that passes a question on to me.</li>
          <li>Hearts, &ldquo;This helped&rdquo; and tool use are kept as plain totals, with nothing about who added to them.</li>
          <li>Analytics are cookieless and aggregated. Nothing here builds a profile of you.</li>
          <li>
            Ask me to see or delete anything I hold about you at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </li>
        </ul>
      }
    >
      <h2>Who I am</h2>
      <p>
        sahilbansal.net is the personal website of Sahil Bansal, an individual based in Gurugram, India. I am the person responsible for the
        personal data described here. You can reach me at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>What this site collects, and why</h2>
      <h3>When you send a message</h3>
      <p>
        The contact form collects your name, email address, your message and, if you pick one, a topic. They are sent to{" "}
        <a href="https://formspree.io/legal/privacy-policy">Formspree</a>, which forwards them to my inbox. I use them only to read and answer
        your message. Your IP address is used briefly, in memory, to limit how many messages one connection can send; it is not stored.
      </p>
      <p>
        I keep messages in my email for as long as the conversation is useful, and delete them when you ask. Formspree keeps a copy under its
        own retention policy.
      </p>

      <h3>When you use the assistant</h3>
      <p>
        The chat assistant answers questions about my work. To generate an answer, your messages, the recent conversation and the address of the
        page you are on are sent to an AI model provider (currently one of Google Gemini, Mistral, OpenRouter, Groq and GitHub Models, depending on
        availability). This site does not
        save the conversation on its servers. The providers process it under their own terms and may keep it for a limited time for abuse
        monitoring. Please don&apos;t share anything sensitive in the chat.
      </p>
      <p>
        If an answer doesn&apos;t help, you can choose to pass your question on to me. Only then is it stored: the words of that one question and
        the time, without your name, address or the rest of the chat, for up to 90 days. The thumbs under an answer add one to a daily total.
      </p>
      <p>The conversation is kept in your browser&apos;s session storage so it survives a page change, and it is cleared when you close the tab.</p>

      <h3>When you use the AWS savings estimator</h3>
      <p>
        The numbers you type and any bill you import are read by your browser and are not sent to me or anyone else. They stay in your
        browser&apos;s local storage until you clear them. A link you copy from the estimator holds your numbers, so anyone you give it to can read
        them. If you choose to send me your plan, a short summary is put into the contact letter for you to edit first.
      </p>

      <h3>When you check a plan or a job description</h3>
      <p>
        The Terraform plan checker and the job match read what you paste in your browser. It is not sent to me or anyone else, and it is gone
        when you leave the page.
      </p>

      <h3 id="wall">When you draw on the wall</h3>
      <p>
        A drawing you put on the wall is stored in a database at <a href="https://supabase.com/privacy">Supabase</a>, with the name you signed
        it with, if any, and the time. Until I approve it, only I can see it. Once it is up, anyone can: on the wall, on the home page while it is one of
        the newest, on a page of its own, and in the picture that appears when a link is shared. Your IP address is used briefly, in memory, to
        limit how many drawings one connection can send; it is not stored. Ask me and I will take yours down and delete it; a copy may
        linger in caches for a while, and in places where someone already shared it. The <a href="/terms#wall">terms</a> say what may go up.
      </p>
      <p>
        A heart on a drawing, or &ldquo;This helped&rdquo; at the end of an essay or case study, adds one to a number at Supabase. Which ones you
        pressed is remembered only in your own browser.
      </p>

      <h3>What gets used</h3>
      <p>
        When someone uses a tool, opens the search, the terminal or the booking calendar, downloads the résumé, shares a page, asks the assistant,
        sends a letter or books a call, one is added to that day&apos;s total, for example &ldquo;bills read: 3&rdquo;. The number of readers each day
        is written down the same way. That is all that is kept, also at Supabase: no visitor, no address, and never what was in the bill, the plan,
        the letter or the chat.
      </p>

      <h3>Analytics and performance</h3>
      <p>
        I use Vercel Web Analytics and Speed Insights to see which pages are read and how fast they load. They do not use cookies, do not
        identify you across sites, and report only aggregated numbers such as page views, country, browser and loading times. The reader
        count in the header and the status page show those same site-wide totals, never anything about one visitor.
      </p>

      <h3>Hosting logs</h3>
      <p>
        The site is hosted on Vercel. Like any web host, Vercel processes technical data such as your IP address, browser and the pages
        requested, to deliver the site and protect it from abuse. These logs are kept for a short period and are not used to profile you.
      </p>

      <h2>Where it is kept, and for how long</h2>
      <div className="not-prose overflow-x-auto" tabIndex={0} role="region" aria-label="Where data is kept, table">
        <table className="!table">
          <thead>
            <tr>
              <th scope="col">What</th>
              <th scope="col">Where</th>
              <th scope="col">How long</th>
            </tr>
          </thead>
          <tbody>
            {KEPT.map(([what, where, long]) => (
              <tr key={what}>
                <th scope="row">{what}</th>
                <td>{where}</td>
                <td>{long}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>These companies may process data outside your country, including outside India, the EU and the UK, under their own safeguards.</p>

      <h2>What this site does not do</h2>
      <ul>
        <li>It does not set tracking, advertising or social-media cookies.</li>
        <li>It does not sell, rent or share your data for marketing.</li>
        <li>It does not load third-party fonts, trackers or embedded social widgets.</li>
      </ul>

      <h2>Other sites</h2>
      <p>
        Links to LinkedIn, GitHub, X, Medium and Cal.com (for booking a call) take you to services with their own privacy policies. Booking a
        call through Cal.com shares the details you enter there with Cal.com and with me.
      </p>

      <h2>Your rights</h2>
      <p>
        Wherever you are, you can ask me what personal data I hold about you, ask me to correct or delete it, or withdraw consent for me to
        keep it. Depending on where you live, laws such as India&apos;s Digital Personal Data Protection Act, 2023 and the EU or UK GDPR give
        you these rights formally, along with the right to complain to your data protection authority. Email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> and I will reply within 30 days.
      </p>

      <h2>Children</h2>
      <p>This site is meant for professional visitors and is not directed at children under 18.</p>

      <h2>Changes</h2>
      <p>If this policy changes, the date at the top changes with it. Significant changes will be noted on this page.</p>
    </LegalPage>
  );
}
