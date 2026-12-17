"use client";

import Link from "next/link";
import { useCatalog } from "@/commerce/catalog";
import { ProductImage } from "@/components/shop/ProductImage";
import { ShopListing } from "@/components/shop/ShopListing";
import { CATEGORY_IMAGES } from "@/lib/images";

export default function AccessoriesPage() {
  const { ready, catalog } = useCatalog();
  const root = catalog.categories.find((c) => c.slug === "accessories");
  const subs = (root?.children ?? []).map((child) => ({
    ...child,
    count: catalog.products.filter((p) => p.category.id === child.id).length,
  }));

  return (
    <ShopListing
      title="Accessories"
      description={root?.description || "Helmets, locks, lights and riding essentials."}
      banner={{ image: root?.image || CATEGORY_IMAGES.accessories, eyebrow: "Gear up" }}
      baseFilters={{ categories: ["accessories"] }}
      breadcrumbs={[{ label: "Accessories" }]}
    >
      {(!ready || subs.length > 0) && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {!ready
            ? Array.from({ length: 2 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/5" />)
            : subs.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/categories/${sub.slug}`}
                  className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-surface-elevated p-3 transition hover:border-accent/50"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface">
                    <ProductImage src={sub.image || CATEGORY_IMAGES[sub.slug] || ""} alt="" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white group-hover:text-accent">{sub.name}</p>
                    <p className="text-xs text-white/45">{sub.count} product{sub.count === 1 ? "" : "s"}</p>
                  </div>
                </Link>
              ))}
        </div>
      )}
    </ShopListing>
  );
}
