"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCatalog } from "@/commerce/catalog";
import { ShopListing } from "@/components/shop/ShopListing";
import { NotFoundState } from "@/components/shop/NotFoundState";
import { CATEGORY_IMAGES } from "@/lib/images";
import { cn } from "@/lib/utils";

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const { ready, catalog } = useCatalog();
  const category = catalog.categories.find((c) => c.slug === slug);

  if (ready && !category) {
    return (
      <NotFoundState
        title="Category not found"
        text="This category may have been renamed or hidden."
        links={catalog.topCategories.filter((c) => c.productCount > 0).map((c) => ({ label: c.name, href: `/categories/${c.slug}` }))}
      />
    );
  }

  const parent = category?.parentId ? catalog.categories.find((c) => c.id === category.parentId) : undefined;
  const siblings = parent ? parent.children : category?.children ?? [];
  const chipsParent = parent ?? category;

  return (
    <ShopListing
      title={category?.name ?? "Loading…"}
      description={category?.description || undefined}
      banner={category ? { image: category.image || CATEGORY_IMAGES[category.slug] || "", eyebrow: parent ? parent.name : "Shop by category" } : undefined}
      baseFilters={{ categories: [slug] }}
      hideFilters={category && category.children.length === 0 ? ["category"] : []}
      breadcrumbs={[
        { label: "All Products", href: "/products" },
        ...(parent ? [{ label: parent.name, href: `/categories/${parent.slug}` }] : []),
        { label: category?.name ?? "" },
      ]}
    >
      {chipsParent && siblings.length > 0 && (
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
          <Chip href={`/categories/${chipsParent.slug}`} active={chipsParent.slug === slug}>
            All {chipsParent.name}
          </Chip>
          {siblings.map((child) => (
            <Chip key={child.id} href={`/categories/${child.slug}`} active={child.slug === slug}>
              {child.name}
            </Chip>
          ))}
        </div>
      )}
    </ShopListing>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium",
        active ? "border-accent bg-accent text-black" : "border-white/15 text-white/80 hover:border-white/40",
      )}
    >
      {children}
    </Link>
  );
}
