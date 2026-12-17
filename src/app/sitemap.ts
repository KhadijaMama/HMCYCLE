import type { MetadataRoute } from "next";
import { getServerState } from "@/commerce/server-content";
import { absoluteUrl } from "@/lib/seo";

/** All public pages for search engines. Sample mode reads the seed; the backend will supply live data. */
export default function sitemap(): MetadataRoute.Sitemap {
  const s = getServerState();
  const now = new Date();
  const routes = s.content.seo.routes;

  const fixed = ["/", "/products", "/brands", "/accessories", "/shop-by-age", "/blog", "/contact", "/test-ride", "/service"];
  const fixedEntries: MetadataRoute.Sitemap = fixed
    .filter((path) => !routes[path]?.noIndex)
    .map((path) => ({
      url: absoluteUrl(path),
      lastModified: now,
      changeFrequency: path === "/" || path === "/products" ? "daily" : "weekly",
      priority: path === "/" ? 1 : 0.8,
    }));

  const activeCategoryIds = new Set(s.categories.filter((c) => c.active).map((c) => c.id));
  const activeProducts = s.products.filter((p) => p.status === "ACTIVE" && activeCategoryIds.has(p.categoryId));
  const brandIdsWithProducts = new Set(activeProducts.map((p) => p.brandId));

  const categories: MetadataRoute.Sitemap = s.categories
    .filter((c) => c.active && !c.seo?.noIndex)
    .map((c) => ({ url: absoluteUrl(`/categories/${c.slug}`), lastModified: now, changeFrequency: "weekly", priority: 0.8 }));

  const brands: MetadataRoute.Sitemap = s.brands
    .filter((b) => b.active && brandIdsWithProducts.has(b.id) && !b.seo?.noIndex)
    .map((b) => ({ url: absoluteUrl(`/brands/${b.slug}`), lastModified: now, changeFrequency: "weekly", priority: 0.6 }));

  const products: MetadataRoute.Sitemap = activeProducts
    .filter((p) => !p.seo?.noIndex)
    .map((p) => ({
      url: absoluteUrl(`/products/${p.slug}`),
      lastModified: new Date(p.createdAt),
      changeFrequency: "weekly",
      priority: 0.7,
      images: p.images.slice(0, 3).map(absoluteUrl),
    }));

  const pages: MetadataRoute.Sitemap = s.content.pages
    .filter((p) => p.status === "PUBLISHED" && !p.seo.noIndex)
    .map((p) => ({ url: absoluteUrl(`/${p.slug}`), lastModified: new Date(p.updatedAt), changeFrequency: "monthly", priority: 0.4 }));

  const posts: MetadataRoute.Sitemap = s.content.blogPosts
    .filter((p) => p.status === "PUBLISHED" && !p.seo.noIndex)
    .map((p) => ({ url: absoluteUrl(`/blog/${p.slug}`), lastModified: new Date(p.updatedAt), changeFrequency: "monthly", priority: 0.6 }));

  return [...fixedEntries, ...categories, ...brands, ...products, ...pages, ...posts];
}
