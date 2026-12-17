"use client";

import { ProductForm } from "@/admin/components/catalog/ProductForm";
import { PageHeader } from "@/admin/ui";

export default function NewProductPage() {
  return (
    <>
      <PageHeader
        title="Add product"
        subtitle="Create a bicycle or accessory. Stock is added from the Stock screen."
        back={{ href: "/admin/products", label: "Products" }}
      />
      <ProductForm />
    </>
  );
}
