/**
 * SEO helpers for server pages: metadata from SeoMeta records and JSON-LD
 * structured data (Organization, LocalBusiness, Product, Article, FAQPage,
 * BreadcrumbList) used by Google and AI answer engines (AEO).
 */
import type { Metadata } from "next";
import { getServerState } from "@/commerce/server-content";
import type { FaqItem, SeoMeta } from "@/commerce/types";

export function siteUrl() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const fromContent = getServerState().content.seo.siteUrl;
  return (fromEnv || fromContent || "http://localhost:3000").replace(/\/$/, "");
}

export function absoluteUrl(path: string) {
  if (!path) return siteUrl();
  if (/^https?:\/\//.test(path)) return path;
  return `${siteUrl()}${path.startsWith("/") ? "" : "/"}${path}`;
}

type MetaInput = {
  path: string;
  /** Page-specific SEO set by the super admin (may be empty). */
  seo?: Partial<SeoMeta> | null;
  /** Used when the SEO title/description are empty. */
  fallbackTitle?: string;
  fallbackDescription?: string;
  image?: string;
  type?: "website" | "article";
  publishedTime?: string;
};

/** Build Next.js metadata: admin SEO first, then the page's own text, then site defaults. */
export function buildMetadata({ path, seo, fallbackTitle, fallbackDescription, image, type = "website", publishedTime }: MetaInput): Metadata {
  const site = getServerState().content.seo;
  const title = seo?.title?.trim() || fallbackTitle || site.defaultTitle;
  const description = seo?.description?.trim() || fallbackDescription || site.defaultDescription;
  const ogImage = seo?.ogImage?.trim() || image || site.ogImage;
  const canonical = seo?.canonical?.trim() || absoluteUrl(path);
  const keywords = (seo?.keywords?.trim() || site.defaultKeywords)
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  return {
    // An admin-set title is used as-is; other titles get the site template.
    title: (seo?.title?.trim() || path === "/") ? { absolute: title } : title,
    description,
    keywords,
    alternates: { canonical },
    robots: seo?.noIndex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: site.siteName,
      locale: "en_IN",
      type,
      ...(publishedTime ? { publishedTime } : {}),
      images: ogImage ? [{ url: absoluteUrl(ogImage) }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [absoluteUrl(ogImage)] : undefined,
    },
  };
}

/** SEO of a fixed storefront route ("/", "/products", ...). */
export function routeMetadata(path: string, fallbackTitle?: string, fallbackDescription?: string): Metadata {
  const seo = getServerState().content.seo.routes[path];
  return buildMetadata({ path, seo, fallbackTitle, fallbackDescription });
}

/* ------------------------------------------------------------------ */
/* JSON-LD                                                             */
/* ------------------------------------------------------------------ */

export function organizationSchema() {
  const s = getServerState();
  const shops = s.locations.filter((l) => l.active && l.type === "SHOP");
  const social = Object.values(s.content.social).filter((v) => v.startsWith("http"));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl()}/#organization`,
        name: s.settings.storeName,
        url: siteUrl(),
        logo: absoluteUrl("/favicon.ico"),
        email: s.settings.supportEmail,
        telephone: s.settings.supportPhone,
        sameAs: social,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl()}/#website`,
        url: siteUrl(),
        name: s.content.seo.siteName,
        publisher: { "@id": `${siteUrl()}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteUrl()}/products?search={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      ...shops.map((shop) => ({
        "@type": "BicycleStore",
        "@id": `${siteUrl()}/#${shop.code.toLowerCase()}`,
        name: `${s.settings.storeName} ${shop.name}`,
        parentOrganization: { "@id": `${siteUrl()}/#organization` },
        telephone: shop.phone,
        url: siteUrl(),
        image: absoluteUrl(s.content.seo.ogImage),
        priceRange: "₹₹",
        address: {
          "@type": "PostalAddress",
          streetAddress: shop.address,
          addressLocality: shop.city,
          addressRegion: "Gujarat",
          addressCountry: "IN",
        },
        openingHoursSpecification: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
          opens: "10:00",
          closes: "20:30",
        },
      })),
    ],
  };
}

export function faqSchema(faqs: FaqItem[]) {
  const items = faqs.filter((f) => f.q.trim() && f.a.trim());
  if (!items.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function productSchema(input: {
  name: string;
  description: string;
  images: string[];
  sku: string;
  brand?: string;
  price: number;
  inStock: boolean;
  path: string;
  category?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description,
    image: input.images.map(absoluteUrl),
    sku: input.sku,
    category: input.category,
    brand: input.brand ? { "@type": "Brand", name: input.brand } : undefined,
    offers: {
      "@type": "Offer",
      url: absoluteUrl(input.path),
      priceCurrency: "INR",
      price: input.price,
      availability: input.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@id": `${siteUrl()}/#organization` },
    },
  };
}

export function articleSchema(input: {
  title: string;
  description: string;
  image: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.title,
    description: input.description,
    image: input.image ? [absoluteUrl(input.image)] : undefined,
    author: { "@type": "Person", name: input.author },
    publisher: { "@id": `${siteUrl()}/#organization` },
    datePublished: input.publishedAt,
    dateModified: input.updatedAt,
    mainEntityOfPage: absoluteUrl(input.path),
  };
}
