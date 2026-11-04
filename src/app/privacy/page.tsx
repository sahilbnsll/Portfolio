import { promises as fs } from "fs";
import path from "path";
import ReactMarkdown from "react-markdown";
import type { Metadata } from "next";
import { metadataFor } from "@/lib/seo-pages";

export const metadata: Metadata = metadataFor("privacy");

async function getPrivacyContent() {
  const filePath = path.join(process.cwd(), 'src/data/privacy.md');
  const content = await fs.readFile(filePath, 'utf-8');
  return content;
}

export default async function PrivacyPage() {
  const privacyContent = await getPrivacyContent();
  
  return (
    <article className="mt-8 flex flex-col gap-8 pb-16">
      <h1 data-animate className="title">privacy policy.</h1>
      
      <div data-animate data-tilt="1" className="prose dark:prose-invert">
        <ReactMarkdown>{privacyContent}</ReactMarkdown>
      </div>
    </article>
  );
}