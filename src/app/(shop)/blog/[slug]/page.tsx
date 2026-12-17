import type { Metadata } from "next";
import { collectFaqs } from "@/commerce/content";
import { getServerState } from "@/commerce/server-content";
import { BlogPostView } from "@/components/content/BlogPostView";
import { JsonLd } from "@/components/seo/JsonLd";
import { articleSchema, breadcrumbSchema, buildMetadata, faqSchema } from "@/lib/seo";

type Props = {
  params: Promise<{ slug: string }>;
};

function findPost(slug: string) {
  return getServerState().content.blogPosts.find((p) => p.slug === slug && p.status === "PUBLISHED");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = findPost(slug);
  if (!post) {
    // Posts written in the admin panel exist only in the browser until the backend is connected.
    return { title: "Blog", robots: { index: false, follow: true } };
  }
  return buildMetadata({
    path: `/blog/${post.slug}`,
    seo: post.seo,
    fallbackTitle: post.title,
    fallbackDescription: post.excerpt,
    image: post.cover,
    type: "article",
    publishedTime: post.publishedAt,
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = findPost(slug);
  return (
    <>
      {post && (
        <>
          <JsonLd
            data={articleSchema({
              title: post.seo.title || post.title,
              description: post.seo.description || post.excerpt,
              image: post.seo.ogImage || post.cover,
              author: post.author,
              publishedAt: post.publishedAt,
              updatedAt: post.updatedAt,
              path: `/blog/${post.slug}`,
            })}
          />
          <JsonLd
            data={breadcrumbSchema([
              { name: "Home", path: "/" },
              { name: "Blog", path: "/blog" },
              { name: post.title, path: `/blog/${post.slug}` },
            ])}
          />
          <JsonLd data={faqSchema(collectFaqs(post.blocks, post.seo))} />
        </>
      )}
      <BlogPostView slug={slug} />
    </>
  );
}
