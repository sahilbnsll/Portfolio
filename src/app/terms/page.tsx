import LegalPage from "@/components/legal/LegalPage";
import { metadataFor } from "@/lib/seo-pages";
import { CONTACT_EMAIL } from "@/lib/seo";

export const metadata = metadataFor("terms");

export default function TermsPage() {
  return (
    <LegalPage
      path="/terms"
      eyebrow="Terms"
      title="Terms of use"
      updated="9 December 2026"
      summary={
        <ul className="list-disc space-y-2 pl-5">
          <li>This is a personal portfolio. Read it, share links to it, quote it with credit.</li>
          <li>The writing and case studies are mine; please don&apos;t republish them as your own.</li>
          <li>The AI assistant can be wrong. Treat its answers as a starting point, not a commitment from me.</li>
          <li>Don&apos;t abuse the contact form, the assistant or the site.</li>
        </ul>
      }
    >
      <h2>About these terms</h2>
      <p>
        These terms apply to your use of sahilbansal.net, run by Sahil Bansal in Gurugram, India. By using the site you agree to them. If you
        don&apos;t agree, please don&apos;t use the site.
      </p>

      <h2>Content and ownership</h2>
      <p>
        Unless stated otherwise, the text, case studies, articles, photographs and design on this site are © Sahil Bansal. You may read them,
        link to them and quote short passages with credit and a link back. You may not republish whole articles or case studies, or present
        them as your own, without written permission. Company names and trademarks mentioned belong to their owners and are used only to
        describe my work.
      </p>
      <p>
        Case studies describe work I did for employers and clients. They leave out confidential details, and the numbers are as accurate as I
        can make them from my own records.
      </p>

      <h2>The AI assistant</h2>
      <p>
        The assistant answers questions about my work using information published on this site. It runs on third-party AI models and can make
        mistakes, misread a question or be unavailable. Its answers are not offers, promises or professional advice, and they don&apos;t bind me.
        For anything that matters, confirm with me directly.
      </p>
      <p>Do not use the assistant to generate content unrelated to this site, to probe or attack the service, or to submit anything unlawful.</p>

      <h2>Acceptable use</h2>
      <ul>
        <li>Don&apos;t send spam, automated or bulk messages through the contact form.</li>
        <li>Don&apos;t try to break, overload, scrape at scale or gain unauthorised access to the site or the services behind it.</li>
        <li>Don&apos;t use the site to break the law or harm anyone.</li>
      </ul>
      <p>I may limit or block access that breaks these rules.</p>

      <h2>No warranty</h2>
      <p>
        The site and everything on it are provided as they are, for general information. Technical articles describe what worked in specific
        situations; test anything before you run it in production. To the extent the law allows, I am not liable for losses that come from
        using the site or relying on its content.
      </p>

      <h2>Other sites</h2>
      <p>Links to other sites are for convenience. I am not responsible for their content or their policies.</p>

      <h2>Privacy</h2>
      <p>
        How the site handles personal data is described in the <a href="/privacy">privacy policy</a> and the <a href="/cookies">cookie policy</a>.
      </p>

      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India. Courts in Gurugram, Haryana, have jurisdiction over any dispute about them.</p>

      <h2>Contact and changes</h2>
      <p>
        Questions about these terms go to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. If the terms change, the date at the top
        changes with them.
      </p>
    </LegalPage>
  );
}
