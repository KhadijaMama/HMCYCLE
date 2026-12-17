import type { Metadata } from "next";
import { getServerState } from "@/commerce/server-content";
import { FaqSection } from "@/components/seo/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqSchema, routeMetadata } from "@/lib/seo";
import AccessoriesPageClient from "./AccessoriesPageClient";

export function generateMetadata(): Metadata {
  return routeMetadata("/accessories", "Cycle Accessories");
}

export default function Page() {
  const faqs = getServerState().content.seo.routes["/accessories"]?.faqs ?? [];
  return (
    <>
      <JsonLd data={faqSchema(faqs)} />
      <AccessoriesPageClient />
      <FaqSection source={{ kind: "route", path: "/accessories" }} />
    </>
  );
}
