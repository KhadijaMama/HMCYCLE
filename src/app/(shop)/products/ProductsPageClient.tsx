"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ShopListing } from "@/components/shop/ShopListing";

export default function ProductsPage() {
  return (
    <Suspense fallback={<ShopListing title="All Products" breadcrumbs={[{ label: "All Products" }]} />}>
      <AllProducts />
    </Suspense>
  );
}

function AllProducts() {
  const search = useSearchParams().get("search")?.trim();
  return (
    <ShopListing
      title={search ? `Results for “${search}”` : "All Products"}
      description={search ? undefined : "Bicycles, e-bikes and accessories from every brand we stock."}
      breadcrumbs={search ? [{ label: "All Products", href: "/products" }, { label: "Search" }] : [{ label: "All Products" }]}
    />
  );
}
