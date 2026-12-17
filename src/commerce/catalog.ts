"use client";

/**
 * The storefront's view of the store: only active products, with live
 * stock (what online orders can use), category, brand and prices worked
 * out. Every shop page reads from here, so a change in the admin panel
 * (price, image, stock, new category or brand) shows on the site at once.
 */

import { useMemo } from "react";
import { onlineStock } from "./ops";
import { useCommerce, useHydrated } from "./store";
import type { Brand, Category, CommerceState, Gender, Product, ProductSpecs } from "./types";
import { PRODUCT_PLACEHOLDER } from "@/lib/images";

export type ShopProduct = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  description: string;
  price: number;
  mrp: number;
  /** Percent off MRP, 0 when there is no discount. */
  discount: number;
  images: string[];
  image: string;
  category: Category;
  /** Top-level category (the category itself if it has no parent). */
  rootCategory: Category;
  brand: Brand | null;
  /** Units available for online orders. */
  stock: number;
  inStock: boolean;
  lowStock: boolean;
  specs: ProductSpecs;
  ageMin: number | null;
  ageMax: number | null;
  gender: Gender;
  featured: boolean;
  isNew: boolean;
  topRated: boolean;
  budget: boolean;
  warrantyMonths: number;
  createdAt: string;
  /** Units sold online and in shops (not cancelled or returned). */
  sold: number;
};

export type ShopCategory = Category & {
  children: Category[];
  /** Active products in this category and its sub-categories. */
  productCount: number;
};

export type ShopBrand = Brand & { productCount: number };

export type Catalog = {
  products: ShopProduct[];
  categories: ShopCategory[];
  topCategories: ShopCategory[];
  brands: ShopBrand[];
  bySlug: Map<string, ShopProduct>;
};

function discountOf(price: number, mrp: number) {
  return mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
}

export function buildCatalog(s: CommerceState): Catalog {
  const activeCategories = s.categories.filter((c) => c.active);
  const categoryById = new Map(activeCategories.map((c) => [c.id, c]));
  const brandById = new Map(s.brands.filter((b) => b.active).map((b) => [b.id, b]));

  const sold = new Map<string, number>();
  for (const order of s.orders) {
    if (order.status === "CANCELLED" || order.status === "RETURNED") continue;
    for (const item of order.items) sold.set(item.productId, (sold.get(item.productId) ?? 0) + item.qty);
  }

  const rootOf = (c: Category): Category => {
    let current = c;
    const seen = new Set<string>();
    while (current.parentId && categoryById.has(current.parentId) && !seen.has(current.id)) {
      seen.add(current.id);
      current = categoryById.get(current.parentId)!;
    }
    return current;
  };

  const products: ShopProduct[] = [];
  for (const p of s.products) {
    if (p.status !== "ACTIVE") continue;
    const category = categoryById.get(p.categoryId);
    if (!category) continue; // hidden category hides its products
    products.push(toShopProduct(s, p, category, rootOf(category), brandById.get(p.brandId) ?? null, sold.get(p.id) ?? 0));
  }

  const categories: ShopCategory[] = activeCategories
    .map((c) => {
      const children = activeCategories.filter((x) => x.parentId === c.id).sort((a, b) => a.sortOrder - b.sortOrder);
      const ids = new Set([c.id, ...children.map((x) => x.id)]);
      return { ...c, children, productCount: products.filter((p) => ids.has(p.category.id)).length };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const brands: ShopBrand[] = s.brands
    .filter((b) => b.active)
    .map((b) => ({ ...b, productCount: products.filter((p) => p.brand?.id === b.id).length }));

  return {
    products,
    categories,
    topCategories: categories.filter((c) => !c.parentId || !categoryById.has(c.parentId)),
    brands,
    bySlug: new Map(products.map((p) => [p.slug, p])),
  };
}

function toShopProduct(
  s: CommerceState,
  p: Product,
  category: Category,
  rootCategory: Category,
  brand: Brand | null,
  sold: number,
): ShopProduct {
  const stock = onlineStock(s, p.id);
  const images = p.images.filter(Boolean);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    sku: p.sku,
    description: p.description,
    price: p.price,
    mrp: p.mrp,
    discount: discountOf(p.price, p.mrp),
    images,
    image: images[0] ?? PRODUCT_PLACEHOLDER,
    category,
    rootCategory,
    brand,
    stock,
    inStock: stock > 0,
    lowStock: stock > 0 && stock <= p.lowStockThreshold,
    specs: p.specs,
    ageMin: p.ageMin,
    ageMax: p.ageMax,
    gender: p.gender,
    featured: p.featured,
    isNew: p.isNew,
    topRated: p.topRated,
    budget: p.budget,
    warrantyMonths: p.warrantyMonths,
    createdAt: p.createdAt,
    sold,
  };
}

/** The catalog plus `ready` (false until browser data has loaded). */
export function useCatalog() {
  const state = useCommerce();
  const ready = useHydrated();
  const catalog = useMemo(() => buildCatalog(state), [state]);
  return { ready, catalog, state };
}

/* ------------------------------------------------------------------ */
/* Filtering and sorting                                               */
/* ------------------------------------------------------------------ */

export const SHOP_SORTS = [
  { value: "featured", label: "Featured" },
  { value: "popular", label: "Best selling" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "discount", label: "Biggest discount" },
] as const;

export type ShopSort = (typeof SHOP_SORTS)[number]["value"];

export type ShopFilters = {
  /** Category slugs; a parent includes its sub-categories. */
  categories?: string[];
  /** Leave out these top-level category slugs (e.g. accessories). */
  excludeCategories?: string[];
  brands?: string[];
  minPrice?: number;
  maxPrice?: number;
  age?: number;
  inStockOnly?: boolean;
  search?: string;
  flag?: "featured" | "isNew" | "topRated" | "budget";
};

export function filterProducts(products: ShopProduct[], f: ShopFilters) {
  const q = f.search?.trim().toLowerCase();
  return products.filter((p) => {
    if (f.categories?.length) {
      const hit = f.categories.some((slug) => p.category.slug === slug || p.rootCategory.slug === slug);
      if (!hit) return false;
    }
    if (f.excludeCategories?.length && f.excludeCategories.includes(p.rootCategory.slug)) return false;
    if (f.brands?.length && !(p.brand && f.brands.includes(p.brand.slug))) return false;
    if (f.minPrice !== undefined && p.price < f.minPrice) return false;
    if (f.maxPrice !== undefined && p.price > f.maxPrice) return false;
    if (f.age !== undefined && ((p.ageMin !== null && f.age < p.ageMin) || (p.ageMax !== null && f.age > p.ageMax))) return false;
    if (f.inStockOnly && !p.inStock) return false;
    if (f.flag && !p[f.flag]) return false;
    if (q) {
      const text = `${p.name} ${p.brand?.name ?? ""} ${p.category.name} ${p.rootCategory.name} ${p.sku} ${p.description}`.toLowerCase();
      if (!q.split(/\s+/).every((word) => text.includes(word))) return false;
    }
    return true;
  });
}

export function sortProducts(products: ShopProduct[], sort: ShopSort = "featured") {
  const list = [...products];
  // Out-of-stock products always go last.
  const stockFirst = (a: ShopProduct, b: ShopProduct) => Number(b.inStock) - Number(a.inStock);
  const by: Record<ShopSort, (a: ShopProduct, b: ShopProduct) => number> = {
    featured: (a, b) => Number(b.featured) - Number(a.featured) || b.sold - a.sold,
    popular: (a, b) => b.sold - a.sold,
    newest: (a, b) => Number(b.isNew) - Number(a.isNew) || b.createdAt.localeCompare(a.createdAt),
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    discount: (a, b) => b.discount - a.discount,
  };
  return list.sort((a, b) => stockFirst(a, b) || by[sort](a, b));
}

/** Units of a product sitting in each shop, for "available in store". */
export function storeAvailability(s: CommerceState, productId: string) {
  return s.locations
    .filter((l) => l.active && l.type === "SHOP")
    .map((l) => {
      const floors = new Set(s.floors.filter((f) => f.locationId === l.id && f.active).map((f) => f.id));
      const qty = s.stock
        .filter((x) => x.productId === productId && floors.has(x.floorId))
        .reduce((sum, x) => sum + x.qty, 0);
      return { location: l, qty };
    });
}

export function formatAge(min: number | null, max: number | null) {
  if (min === null && max === null) return "";
  if (min !== null && max !== null) return `Age ${min}–${max} yrs`;
  if (min !== null) return `Age ${min}+ yrs`;
  return `Up to ${max} yrs`;
}
