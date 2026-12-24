import { searchIndex } from "@/lib/search-index";

// The index site search reads, fetched the first time search opens.
export const dynamic = "force-static";

export function GET() {
  return Response.json(searchIndex(), { headers: { "X-Robots-Tag": "noindex" } });
}
