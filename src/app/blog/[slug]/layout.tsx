import JsonLd from "@/components/JsonLd";
import { POSTS, slugOf } from "@/lib/blog";
import { breadcrumbSchema } from "@/lib/seo";

// Breadcrumbs (Home > Blog > article) for search results. The article's own BlogPosting data is
// in page.tsx.
export default function BlogPostLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  const post = POSTS.find((p) => slugOf(p) === params.slug);
  return (
    <>
      {post ? (
        <JsonLd
          data={breadcrumbSchema([
            ["Blog", "/blog"],
            [post.title, `/blog/${params.slug}`],
          ])}
        />
      ) : null}
      {children}
    </>
  );
}
