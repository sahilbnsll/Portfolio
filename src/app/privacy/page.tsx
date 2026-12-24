import LegalPage from "@/components/legal/LegalPage";
import { metadataFor } from "@/lib/seo-pages";
import { CONTACT_EMAIL } from "@/lib/seo";

export const metadata = metadataFor("privacy");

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
          <li>Chat messages go to an AI provider to generate the answer. This site does not store them.</li>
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
        The chat assistant answers questions about my work. To generate an answer, your messages and the recent conversation are sent to an AI
        model provider (currently one or more of OpenRouter, Groq, Google Gemini and Mistral, depending on availability). This site does not
        save the conversation on its servers. The providers process it under their own terms and may keep it for a limited time for abuse
        monitoring. Please don&apos;t share anything sensitive in the chat.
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

      <h3>When you draw on the wall</h3>
      <p>
        A drawing you put on the wall is stored in a database at <a href="https://supabase.com/privacy">Supabase</a>, with the name you signed
        it with, if any, and the time. I look at it before it goes up, and then anyone can see it. Your IP address is used briefly, in memory, to
        limit how many drawings one connection can send; it is not stored. Ask me and I will take yours down and delete it.
      </p>

      <h3>What gets used</h3>
      <p>
        When someone uses a tool, sends a letter or books a call, one is added to that day&apos;s total, for example &ldquo;bills read: 3&rdquo;.
        That is all that is kept, also at Supabase: no visitor, no address, and never what was in the bill, the plan or the letter.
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
