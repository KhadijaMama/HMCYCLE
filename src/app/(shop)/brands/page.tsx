import type { Metadata } from "next";
import { getServerState } from "@/commerce/server-content";
import { FaqSection } from "@/components/seo/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbSchema, faqSchema, routeMetadata } from "@/lib/seo";
import BrandsPageClient from "./BrandsPageClient";

export function generateMetadata(): Metadata {
  return routeMetadata("/brands", "Cycle Brands");
}

export default function BrandsPage() {
  const faqs = getServerState().content.seo.routes["/brands"]?.faqs ?? [];
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Brands", path: "/brands" }])} />
      <JsonLd data={faqSchema(faqs)} />
      <BrandsPageClient />
      <FaqSection source={{ kind: "route", path: "/brands" }} />
    </>
  );
}
