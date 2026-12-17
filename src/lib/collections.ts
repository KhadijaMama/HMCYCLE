import type { ShopFilters } from "@/commerce/catalog";

/**
 * Old /collections/<slug> links mapped to catalog filters, so links
 * shared before the storefront rebuild keep working.
 */
const COLLECTION_FILTERS: Record<string, ShopFilters> = {
  "all-bicycles": { excludeCategories: ["accessories"] },
  all: {},
  mtb: { categories: ["mountain-bikes"] },
  "mtb-non-geared": { categories: ["mountain-bikes"] },
  road: { categories: ["road-bikes"] },
  hybrid: { categories: ["hybrid-bikes"] },
  "hybrid-non-geared": { categories: ["hybrid-bikes"] },
  teens: { categories: ["kids-bikes"] },
  speciality: { categories: ["mountain-bikes", "electric-bikes"] },
  "e-bikes": { categories: ["electric-bikes"] },
  "all-accessories": { categories: ["accessories"] },
};

/** Filters for a collection slug. An unknown slug is treated as a category slug. */
export function collectionFilters(slug: string): { filters: ShopFilters; known: boolean } {
  const known = COLLECTION_FILTERS[slug];
  return known ? { filters: known, known: true } : { filters: { categories: [slug] }, known: false };
}

/** Kept for older imports: categories now have their own pages. */
export function categoryToCollectionSlug(categorySlug: string) {
  return categorySlug;
}

export function getCollectionHref(categorySlug: string) {
  return `/categories/${categorySlug}`;
}
