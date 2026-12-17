"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCatalog } from "@/commerce/catalog";
import { ShopListing } from "@/components/shop/ShopListing";
import { NotFoundState } from "@/components/shop/NotFoundState";
import { brandImage } from "@/lib/images";

export default function BrandPage() {
  const { slug } = useParams<{ slug: string }>();
  const { ready, catalog } = useCatalog();
  const brand = catalog.brands.find((b) => b.slug === slug);

  if (ready && !brand) {
    return (
      <NotFoundState
        title="Brand not found"
        text="We could not find this brand. Have a look at the brands we stock."
        links={[{ label: "All brands", href: "/brands" }]}
      />
    );
  }

  // Top-level categories this brand has products in.
  const categories = new Map<string, { name: string; count: number }>();
  for (const p of catalog.products) {
    if (p.brand?.slug !== slug) continue;
    const c = categories.get(p.rootCategory.slug);
    categories.set(p.rootCategory.slug, { name: p.rootCategory.name, count: (c?.count ?? 0) + 1 });
  }

  return (
    <ShopListing
      title={brand?.name ?? "Loading…"}
      description={
        brand ? `${brand.description ? `${brand.description} ` : ""}${brand.productCount} product${brand.productCount === 1 ? "" : "s"} available.` : undefined
      }
      banner={{ image: brandImage(slug), eyebrow: "Brand" }}
      baseFilters={{ brands: [slug] }}
      hideFilters={["brand"]}
      breadcrumbs={[{ label: "Brands", href: "/brands" }, { label: brand?.name ?? "" }]}
    >
      {categories.size > 1 && (
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
          {[...categories].map(([catSlug, c]) => (
            <Link
              key={catSlug}
              href={`/brands/${slug}?category=${catSlug}`}
              scroll={false}
              className="flex h-10 shrink-0 items-center gap-2 rounded-full border border-white/15 px-4 text-sm text-white/80 hover:border-white/40"
            >
              {c.name} <span className="text-xs text-white/40">{c.count}</span>
            </Link>
          ))}
        </div>
      )}
    </ShopListing>
  );
}
