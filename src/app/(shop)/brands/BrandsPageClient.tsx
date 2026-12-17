"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useCatalog } from "@/commerce/catalog";
import { ProductImage } from "@/components/shop/ProductImage";
import { Container } from "@/components/shop/Sections";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { brandImage } from "@/lib/images";

export default function BrandsPage() {
  const { ready, catalog } = useCatalog();
  const brands = [...catalog.brands].sort(
    (a, b) => Number(b.productCount > 0) - Number(a.productCount > 0) || b.productCount - a.productCount || a.name.localeCompare(b.name),
  );

  return (
    <Container className="pb-16 pt-6 sm:pt-8">
      <Breadcrumbs items={[{ label: "Brands" }]} />
      <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">One store, many brands</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Shop by Brand</h1>
      <p className="mt-2 max-w-2xl text-sm text-white/55 sm:text-base">
        Compare bicycles from the brands you trust and pick the ride that fits you.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!ready
          ? Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[16/10] animate-pulse rounded-2xl bg-white/5" />)
          : brands.map((brand) => (
              <Link
                key={brand.id}
                href={`/brands/${brand.slug}`}
                className="group relative block aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-surface transition hover:border-accent/50"
              >
                <ProductImage src={brandImage(brand.slug)} alt={brand.name} className="opacity-60 transition duration-500 group-hover:scale-105 group-hover:opacity-75" />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-2xl font-semibold text-white group-hover:text-accent">{brand.name}</h2>
                      {brand.description && <p className="mt-1 line-clamp-2 text-sm text-white/65">{brand.description}</p>}
                    </div>
                    <ArrowRight className="mb-1 h-5 w-5 shrink-0 text-accent transition group-hover:translate-x-1" />
                  </div>
                  <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-white/50">
                    {brand.productCount > 0 ? `${brand.productCount} product${brand.productCount === 1 ? "" : "s"}` : "Coming soon"}
                  </p>
                </div>
              </Link>
            ))}
      </div>
    </Container>
  );
}
