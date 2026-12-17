"use client";

import { useParams } from "next/navigation";
import { useCatalog } from "@/commerce/catalog";
import { ShopListing } from "@/components/shop/ShopListing";
import { NotFoundState } from "@/components/shop/NotFoundState";
import { collectionFilters } from "@/lib/collections";
import { CATEGORY_IMAGES } from "@/lib/images";
import { getCollection } from "@/lib/site-config";

/** Old collection links, now shown with the live catalog. */
export default function CollectionPage() {
  const { slug } = useParams<{ slug: string }>();
  const { ready, catalog } = useCatalog();
  const { filters, known } = collectionFilters(slug);
  const collection = getCollection(slug);
  const category = catalog.categories.find((c) => c.slug === (filters.categories?.[0] ?? ""));

  if (ready && !known && !category) {
    return <NotFoundState title="Collection not found" text="This collection is no longer available." />;
  }

  const title = collection?.title ?? category?.name ?? "Collection";
  const image = category ? category.image || CATEGORY_IMAGES[category.slug] : "";

  return (
    <ShopListing
      title={title}
      description={collection?.description ?? category?.description}
      banner={image ? { image, eyebrow: "Collection" } : undefined}
      baseFilters={filters}
      breadcrumbs={[{ label: "All Products", href: "/products" }, { label: title }]}
    />
  );
}
