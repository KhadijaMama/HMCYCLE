import type { Metadata } from "next";
import { getServerState } from "@/commerce/server-content";
import { FaqSection } from "@/components/seo/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { CATEGORY_IMAGES } from "@/lib/images";
import { breadcrumbSchema, buildMetadata, faqSchema } from "@/lib/seo";
import CategoryPageClient from "./CategoryPageClient";

type Props = {
  params: Promise<{ slug: string }>;
};

function findCategory(slug: string) {
  const s = getServerState();
  const category = s.categories.find((c) => c.slug === slug && c.active) ?? null;
  const parent = category?.parentId ? s.categories.find((c) => c.id === category.parentId) ?? null : null;
  return { category, parent };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { category } = findCategory(slug);
  if (!category) return { title: "Category not found", robots: { index: false, follow: true } };
  return buildMetadata({
    path: `/categories/${category.slug}`,
    seo: category.seo,
    fallbackTitle: `${category.name} in Surat`,
    fallbackDescription: category.description || `Shop ${category.name.toLowerCase()} online at HM Cycle Surat.`,
    image: category.image || CATEGORY_IMAGES[category.slug],
  });
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const { category, parent } = findCategory(slug);
  return (
    <>
      {category && (
        <>
          <JsonLd
            data={breadcrumbSchema([
              { name: "Home", path: "/" },
              ...(parent ? [{ name: parent.name, path: `/categories/${parent.slug}` }] : []),
              { name: category.name, path: `/categories/${category.slug}` },
            ])}
          />
          <JsonLd data={faqSchema(category.seo?.faqs ?? [])} />
        </>
      )}
      <CategoryPageClient />
      <FaqSection source={{ kind: "category", slug }} />
    </>
  );
}
