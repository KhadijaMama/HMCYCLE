"use client";

/** Which products a home page product section shows. */
import type { Catalog, ShopProduct } from "./catalog";
import { sortProducts } from "./catalog";
import type { HomeSection } from "./types";

/** Products for a home page product section. Newest products come first unless the source says otherwise. */
export function sectionProducts(catalog: Catalog, section: HomeSection): ShopProduct[] {
  const all = catalog.products;
  const inStockFirst = (list: ShopProduct[]) => sortProducts(list, "newest");
  let list: ShopProduct[];
  switch (section.source) {
    case "newest":
      list = sortProducts(all, "newest");
      break;
    case "featured":
      list = inStockFirst(all.filter((p) => p.featured));
      break;
    case "bestsellers":
      list = sortProducts(all, "popular");
      break;
    case "toprated":
      list = inStockFirst(all.filter((p) => p.topRated));
      break;
    case "budget":
      list = sortProducts(
        all.filter((p) => p.budget || p.price < 10000),
        "price-asc",
      );
      break;
    case "discount":
      list = sortProducts(all, "discount");
      break;
    case "category":
      list = inStockFirst(
        all.filter((p) => p.category.slug === section.categorySlug || p.rootCategory.slug === section.categorySlug),
      );
      break;
    case "brand":
      list = inStockFirst(all.filter((p) => p.brand?.slug === section.brandSlug));
      break;
    case "manual":
      list = section.productIds
        .map((id) => all.find((p) => p.id === id))
        .filter((p): p is ShopProduct => Boolean(p));
      break;
  }
  return list.slice(0, Math.max(1, section.limit || 8));
}

/** Link for "View all" on a product section. */
export function sectionHref(section: HomeSection) {
  switch (section.source) {
    case "newest":
      return "/products?sort=newest";
    case "bestsellers":
      return "/products?sort=popular";
    case "discount":
      return "/products?sort=discount";
    case "budget":
      return "/products?max=10000&sort=price-asc";
    case "category":
      return section.categorySlug ? `/categories/${section.categorySlug}` : "/products";
    case "brand":
      return section.brandSlug ? `/brands/${section.brandSlug}` : "/brands";
    default:
      return "/products";
  }
}
