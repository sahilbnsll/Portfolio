import { llmsFullText, textHeaders } from "@/lib/llms";

/** /llms-full.txt: everything on the site in one plain-text file, for language models (src/lib/llms.ts). */
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsFullText(), { headers: textHeaders });
}
