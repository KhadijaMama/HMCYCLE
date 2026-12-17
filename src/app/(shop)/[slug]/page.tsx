import type { Metadata } from "next";
import { collectFaqs } from "@/commerce/content";
import { getServerState } from "@/commerce/server-content";
import { CmsPageView } from "@/components/content/CmsPageView";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbSchema, buildMetadata, faqSchema } from "@/lib/seo";

type Props = {
  params: Promise<{ slug: string }>;
};

function findPage(slug: string) {
  return getServerState().content.pages.find((p) => p.slug === slug && p.status === "PUBLISHED");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = findPage(slug);
  if (!page) {
    // Pages created in the admin panel exist only in the browser until the backend is connected.
    return { title: "HM Cycle", robots: { index: false, follow: true } };
  }
  return buildMetadata({
    path: `/${page.slug}`,
    seo: page.seo,
    fallbackTitle: page.title,
    fallbackDescription: page.excerpt,
  });
}

export default async function CmsPage({ params }: Props) {
  const { slug } = await params;
  const page = findPage(slug);
  return (
    <>
      {page && (
        <>
          <JsonLd
            data={breadcrumbSchema([
              { name: "Home", path: "/" },
              { name: page.title, path: `/${page.slug}` },
            ])}
          />
          <JsonLd data={faqSchema(collectFaqs(page.blocks, page.seo))} />
        </>
      )}
      <CmsPageView slug={slug} />
    </>
  );
}
