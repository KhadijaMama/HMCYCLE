import type { Metadata } from "next";
import { getServerState } from "@/commerce/server-content";
import { onlineStock } from "@/commerce/ops";
import { ProductDetail } from "@/components/product/ProductDetail";
import { FaqSection } from "@/components/seo/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbSchema, buildMetadata, faqSchema, productSchema } from "@/lib/seo";

type Props = {
  params: Promise<{ slug: string }>;
};

function findProduct(slug: string) {
  const s = getServerState();
  const product = s.products.find((p) => p.slug === slug && p.status === "ACTIVE");
  if (!product) return null;
  const category = s.categories.find((c) => c.id === product.categoryId) ?? null;
  const parent = category?.parentId ? s.categories.find((c) => c.id === category.parentId) ?? null : null;
  const brand = s.brands.find((b) => b.id === product.brandId) ?? null;
  return { s, product, category, parent, brand };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = findProduct(decodeURIComponent(slug));
  if (!found) return { title: "Product not found", robots: { index: false, follow: true } };
  const { product, brand } = found;
  return buildMetadata({
    path: `/products/${product.slug}`,
    seo: product.seo,
    fallbackTitle: brand ? `${product.name} – ${brand.name}` : product.name,
    fallbackDescription: product.description.slice(0, 160),
    image: product.images[0],
  });
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const found = findProduct(decoded);

  return (
    <>
      {found && (
        <>
          <JsonLd
            data={productSchema({
              name: found.product.name,
              description: found.product.seo?.description || found.product.description,
              images: found.product.images,
              sku: found.product.sku,
              brand: found.brand?.name,
              price: found.product.price,
              inStock: onlineStock(found.s, found.product.id) > 0,
              path: `/products/${found.product.slug}`,
              category: found.category?.name,
            })}
          />
          <JsonLd
            data={breadcrumbSchema([
              { name: "Home", path: "/" },
              ...(found.parent ? [{ name: found.parent.name, path: `/categories/${found.parent.slug}` }] : []),
              ...(found.category ? [{ name: found.category.name, path: `/categories/${found.category.slug}` }] : []),
              { name: found.product.name, path: `/products/${found.product.slug}` },
            ])}
          />
          <JsonLd data={faqSchema(found.product.seo?.faqs ?? [])} />
        </>
      )}
      <ProductDetail slug={decoded} />
      <FaqSection source={{ kind: "product", slug: decoded }} />
    </>
  );
}
