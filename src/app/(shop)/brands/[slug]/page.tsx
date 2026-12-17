import type { Metadata } from "next";
import { getServerState } from "@/commerce/server-content";
import { FaqSection } from "@/components/seo/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { brandImage } from "@/lib/images";
import { breadcrumbSchema, buildMetadata, faqSchema } from "@/lib/seo";
import BrandPageClient from "./BrandPageClient";

type Props = {
  params: Promise<{ slug: string }>;
};

function findBrand(slug: string) {
  return getServerState().brands.find((b) => b.slug === slug && b.active) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const brand = findBrand(slug);
  if (!brand) return { title: "Brand not found", robots: { index: false, follow: true } };
  return buildMetadata({
    path: `/brands/${brand.slug}`,
    seo: brand.seo,
    fallbackTitle: `${brand.name} Cycles in Surat`,
    fallbackDescription: brand.description || `Shop ${brand.name} bicycles at HM Cycle Surat with full brand warranty.`,
    image: brandImage(brand.slug),
  });
}

export default async function BrandPage({ params }: Props) {
  const { slug } = await params;
  const brand = findBrand(slug);
  return (
    <>
      {brand && (
        <>
          <JsonLd
            data={breadcrumbSchema([
              { name: "Home", path: "/" },
              { name: "Brands", path: "/brands" },
              { name: brand.name, path: `/brands/${brand.slug}` },
            ])}
          />
          <JsonLd data={faqSchema(brand.seo?.faqs ?? [])} />
        </>
      )}
      <BrandPageClient />
      <FaqSection source={{ kind: "brand", slug }} />
    </>
  );
}
