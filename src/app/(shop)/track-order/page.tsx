import type { Metadata } from "next";
import { routeMetadata } from "@/lib/seo";
import TrackOrderPageClient from "./TrackOrderPageClient";

export function generateMetadata(): Metadata {
  // Private lookups: keep this page out of search results.
  return { ...routeMetadata("/track-order", "Track Your Order"), robots: { index: false, follow: true } };
}

export default function TrackOrderPage() {
  return <TrackOrderPageClient />;
}
