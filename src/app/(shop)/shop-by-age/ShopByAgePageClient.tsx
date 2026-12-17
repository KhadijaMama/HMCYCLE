"use client";

import { Suspense, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { sortProducts, useCatalog } from "@/commerce/catalog";
import { AgeFinder } from "@/components/shop/AgeFinder";
import { Container, ProductGrid } from "@/components/shop/Sections";
import { getAgeGroupById, productMatchesAge, productMatchesAgeGroup } from "@/lib/age-groups";

export default function ShopByAgePage() {
  return (
    <Suspense fallback={<Container className="pb-24 pt-6 sm:pt-8"><ProductGrid products={[]} ready={false} /></Container>}>
      <ShopByAge />
    </Suspense>
  );
}

function ShopByAge() {
  const params = useSearchParams();
  const { ready, catalog } = useCatalog();
  const rawAge = params.get("age");
  const parsed = rawAge !== null ? parseInt(rawAge, 10) : NaN;
  const age = !Number.isNaN(parsed) && parsed >= 0 && parsed <= 75 ? parsed : undefined;
  const group = age === undefined ? getAgeGroupById(params.get("group") ?? "") : undefined;

  // Only products with an age range set are age-specific; accessories are left out.
  const products = useMemo(() => {
    const withAge = catalog.products.filter((p) => p.ageMin !== null || p.ageMax !== null);
    const matched = age !== undefined
      ? withAge.filter((p) => productMatchesAge(p, age))
      : group
        ? withAge.filter((p) => productMatchesAgeGroup(p, group))
        : withAge;
    return sortProducts(matched, "featured");
  }, [catalog.products, age, group]);

  const title = group ? `Bikes for ${group.label}` : age !== undefined ? `Bikes for a ${age}-year-old` : "Shop by age";
  const subtitle = group
    ? group.description
    : age !== undefined
      ? `Cycles sized for a ${age}-year-old rider`
      : "The right bike for every rider, from first balance bike to easy-step e-bike.";

  return (
    <Container className="pb-28 pt-6 sm:pt-8 lg:pb-16">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-white/45">
        <Link href="/" className="hover:text-accent">Home</Link> / <span className="text-white/70">Shop by age</span>
      </nav>
      <h1 className="text-2xl font-semibold text-white sm:text-3xl">{title}</h1>
      <p className="mt-1.5 text-sm text-white/55">{subtitle}</p>

      <div className="mt-6">
        <AgeFinder key={`${age ?? ""}-${group?.id ?? ""}`} initialAge={age} initialGroup={group?.id} />
      </div>

      {ready && (
        <p className="mt-8 text-sm text-white/50">
          {products.length} bike{products.length === 1 ? "" : "s"} found
          {(age !== undefined || group) && (
            <>
              {" · "}
              <Link href="/shop-by-age" className="text-accent hover:underline">Show all ages</Link>
            </>
          )}
        </p>
      )}
      <div className="mt-4">
        <ProductGrid
          products={products}
          ready={ready}
          empty={
            <div className="rounded-3xl border border-dashed border-white/15 px-6 py-14 text-center">
              <p className="text-white">No bikes match this age yet.</p>
              <p className="mt-1 text-sm text-white/50">Try a nearby age group, or browse everything.</p>
              <Link href="/products" className="mt-5 inline-block rounded-full bg-accent px-7 py-3 text-xs font-bold uppercase tracking-wider text-black">
                Browse all products
              </Link>
            </div>
          }
        />
      </div>
    </Container>
  );
}
