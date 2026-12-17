import type { Metadata } from "next";
import { getServerState } from "@/commerce/server-content";
import { FaqSection } from "@/components/seo/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqSchema, routeMetadata } from "@/lib/seo";
import ContactPageClient from "./ContactPageClient";

export function generateMetadata(): Metadata {
  return routeMetadata("/contact", "Contact Us");
}

export default function Page() {
  const faqs = getServerState().content.seo.routes["/contact"]?.faqs ?? [];
  return (
    <>
      <JsonLd data={faqSchema(faqs)} />
      <ContactPageClient />
      <FaqSection source={{ kind: "route", path: "/contact" }} />
    </>
  );
}
