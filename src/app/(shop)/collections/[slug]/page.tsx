import type { Metadata } from "next";
import { getServerState } from "@/commerce/server-content";
import { collectionFilters } from "@/lib/collections";
import { absoluteUrl, buildMetadata } from "@/lib/seo";
import { getCollection } from "@/lib/site-config";
import CollectionPageClient from "./CollectionPageClient";

type Props = {
  params: Promise<{ slug: string }>;
};

/** Old collection links point search engines at the matching category page. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { filters } = collectionFilters(slug);
  const only = filters.categories?.length === 1 ? filters.categories[0] : "";
  const category = only ? getServerState().categories.find((c) => c.slug === only) : undefined;
  const collection = getCollection(slug);
  const target = category ? `/categories/${category.slug}` : "/products";
  return buildMetadata({
    path: target,
    seo: { canonical: absoluteUrl(target) },
    fallbackTitle: collection?.title ?? category?.name ?? "Bicycles",
    fallbackDescription: category?.description,
  });
}

export default function CollectionPage() {
  return <CollectionPageClient />;
}
