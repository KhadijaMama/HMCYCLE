import { Suspense } from "react";
import { BlogList } from "@/components/content/BlogList";
import { routeMetadata } from "@/lib/seo";

export function generateMetadata() {
  return routeMetadata("/blog", "Cycling Blog", "Buying guides, cycle size charts, maintenance tips and riding routes around Surat.");
}

export default function BlogPage() {
  return (
    <Suspense>
      <BlogList />
    </Suspense>
  );
}
