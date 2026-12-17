import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { FaqSection } from "@/components/seo/FaqSection";
import { getServerState } from "@/commerce/server-content";
import { breadcrumbSchema, faqSchema, routeMetadata } from "@/lib/seo";
import ProductsPageClient from "./ProductsPageClient";

export function generateMetadata(): Metadata {
  return routeMetadata("/products", "All Bicycles & Accessories");
}

export default function ProductsPage() {
  const faqs = getServerState().content.seo.routes["/products"]?.faqs ?? [];
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "All Products", path: "/products" }])} />
      <JsonLd data={faqSchema(faqs)} />
      <ProductsPageClient />
      <FaqSection source={{ kind: "route", path: "/products" }} />
    </>
  );
}
