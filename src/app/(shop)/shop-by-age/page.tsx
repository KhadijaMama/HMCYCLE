import type { Metadata } from "next";
import { getServerState } from "@/commerce/server-content";
import { FaqSection } from "@/components/seo/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqSchema, routeMetadata } from "@/lib/seo";
import ShopByAgePageClient from "./ShopByAgePageClient";

export function generateMetadata(): Metadata {
  return routeMetadata("/shop-by-age", "Cycles by Age");
}

export default function Page() {
  const faqs = getServerState().content.seo.routes["/shop-by-age"]?.faqs ?? [];
  return (
    <>
      <JsonLd data={faqSchema(faqs)} />
      <ShopByAgePageClient />
      <FaqSection source={{ kind: "route", path: "/shop-by-age" }} />
    </>
  );
}
