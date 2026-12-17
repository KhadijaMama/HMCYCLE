import { getServerState } from "@/commerce/server-content";
import { HomePage } from "@/components/home/HomePage";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqSchema, routeMetadata } from "@/lib/seo";

export function generateMetadata() {
  return routeMetadata("/");
}

export default function Page() {
  const faqs = getServerState().content.seo.routes["/"]?.faqs ?? [];
  return (
    <>
      <JsonLd data={faqSchema(faqs)} />
      <HomePage />
    </>
  );
}
