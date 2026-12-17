import { Suspense } from "react";
import { SeoAdmin } from "@/admin/components/seo/SeoAdmin";

export default function SeoPage() {
  return (
    <Suspense>
      <SeoAdmin />
    </Suspense>
  );
}
