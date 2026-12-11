import { llmsText, textHeaders } from "@/lib/llms";

/** /llms.txt (https://llmstxt.org): the short guide. Built at deploy from the site's data (src/lib/llms.ts). */
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsText(), { headers: textHeaders });
}
