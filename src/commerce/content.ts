/**
 * Helpers for website content: blank records for the editors, labels for
 * the home page builder and the product picker used by product sections.
 */
import type {
  ContentBlock,
  ContentBlockType,
  HeroSlide,
  HomeSection,
  HomeSectionType,
  ProductSource,
  PromoBanner,
  SectionItem,
  SeoMeta,
} from "./types";

export function contentId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");
}

export function emptySeo(partial: Partial<SeoMeta> = {}): SeoMeta {
  return {
    title: "",
    description: "",
    keywords: "",
    ogImage: "",
    canonical: "",
    noIndex: false,
    faqs: [],
    ...partial,
  };
}

export const HOME_SECTION_TYPES: Record<HomeSectionType, { label: string; description: string }> = {
  hero: { label: "Hero slider", description: "Large photo slides at the top with buttons" },
  trust: { label: "Trust bar", description: "Small strip: free delivery, COD, EMI, warranty" },
  categories: { label: "Shop by category", description: "Category tiles with product counts" },
  offers: { label: "Offers & coupons", description: "Active coupon codes with a copy button" },
  products: { label: "Product section", description: "New arrivals, best sellers, featured, a category, a brand or hand-picked products" },
  brands: { label: "Shop by brand", description: "Brand cards" },
  promo: { label: "Promo banners", description: "One to three image banners with buttons" },
  age: { label: "Shop by age", description: "Age groups from toddlers to adults" },
  stats: { label: "Numbers", description: "Big numbers such as happy riders and years in Surat" },
  why: { label: "Why choose us", description: "Benefit cards with icons" },
  stores: { label: "Our stores", description: "Shop addresses with call and directions" },
  reviews: { label: "Customer reviews", description: "Testimonials with star ratings" },
  blog: { label: "Latest blog posts", description: "Newest published blog posts" },
  video: { label: "Video", description: "A YouTube video with a heading" },
  newsletter: { label: "Newsletter / WhatsApp signup", description: "Collect phone numbers for offers" },
  text: { label: "Text block", description: "A heading and paragraph, optional image" },
  cta: { label: "Call to action band", description: "Bold band with one or two buttons" },
};

export const PRODUCT_SOURCES: Record<ProductSource, string> = {
  newest: "New arrivals (newest first)",
  featured: "Featured products",
  bestsellers: "Best sellers",
  toprated: "Top rated",
  budget: "Budget picks",
  discount: "Biggest discounts",
  category: "From one category",
  brand: "From one brand",
  manual: "Hand-picked products",
};

export function blankSlide(partial: Partial<HeroSlide> = {}): HeroSlide {
  return {
    id: contentId("slide"),
    image: "",
    eyebrow: "",
    title: "New slide",
    text: "",
    primaryLabel: "Shop now",
    primaryHref: "/products",
    secondaryLabel: "",
    secondaryHref: "",
    ...partial,
  };
}

export function blankBanner(partial: Partial<PromoBanner> = {}): PromoBanner {
  return {
    id: contentId("banner"),
    image: "",
    eyebrow: "",
    title: "New banner",
    text: "",
    buttonLabel: "Shop now",
    href: "/products",
    ...partial,
  };
}

export function blankItem(partial: Partial<SectionItem> = {}): SectionItem {
  return { id: contentId("item"), icon: "Star", value: "", title: "New item", text: "", ...partial };
}

export function blankSection(type: HomeSectionType, partial: Partial<HomeSection> = {}): HomeSection {
  return {
    id: contentId("sec"),
    type,
    enabled: true,
    eyebrow: "",
    title: HOME_SECTION_TYPES[type].label,
    subtitle: "",
    source: "newest",
    categorySlug: "",
    brandSlug: "",
    productIds: [],
    limit: 8,
    layout: "rail",
    slides: type === "hero" ? [blankSlide()] : [],
    autoplaySeconds: 6,
    banners: type === "promo" ? [blankBanner(), blankBanner()] : [],
    items: [],
    body: "",
    image: "",
    videoUrl: "",
    buttonLabel: "",
    buttonHref: "",
    background: "default",
    ...partial,
  };
}

export const BLOCK_TYPES: Record<ContentBlockType, string> = {
  heading: "Heading",
  paragraph: "Paragraph",
  list: "List",
  image: "Image",
  quote: "Quote",
  callout: "Note box",
  button: "Button",
  faq: "FAQ (questions & answers)",
  table: "Table",
  divider: "Divider",
};

export function blankBlock(type: ContentBlockType): ContentBlock {
  const id = contentId("blk");
  switch (type) {
    case "heading":
      return { id, type, level: 2, text: "Heading" };
    case "paragraph":
      return { id, type, text: "" };
    case "list":
      return { id, type, ordered: false, items: [""] };
    case "image":
      return { id, type, src: "", alt: "", caption: "" };
    case "quote":
      return { id, type, text: "", cite: "" };
    case "callout":
      return { id, type, tone: "info", text: "" };
    case "button":
      return { id, type, label: "Shop now", href: "/products" };
    case "faq":
      return { id, type, items: [{ q: "", a: "" }] };
    case "table":
      return { id, type, rows: [["Column 1", "Column 2"], ["", ""]] };
    case "divider":
      return { id, type };
  }
}

/** Plain text of a page or post, for search snippets and reading time. */
export function blocksToText(blocks: ContentBlock[]) {
  return blocks
    .map((b) => {
      switch (b.type) {
        case "heading":
        case "paragraph":
        case "quote":
        case "callout":
          return b.text;
        case "list":
          return b.items.join(". ");
        case "faq":
          return b.items.map((f) => `${f.q} ${f.a}`).join(" ");
        case "table":
          return b.rows.map((r) => r.join(" ")).join(" ");
        default:
          return "";
      }
    })
    .join(" ")
    .replace(/\*\*|\[|\]\([^)]*\)/g, "");
}

export function readingMinutes(blocks: ContentBlock[]) {
  const words = blocksToText(blocks).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** All FAQ items on a page (blocks + SEO), for FAQPage schema. */
export function collectFaqs(blocks: ContentBlock[], seo?: SeoMeta) {
  const fromBlocks = blocks.flatMap((b) => (b.type === "faq" ? b.items : []));
  return [...fromBlocks, ...(seo?.faqs ?? [])].filter((f) => f.q.trim() && f.a.trim());
}


/** Icon names the home page builder offers (lucide-react names). The storefront maps each to its icon. */
export const SECTION_ICONS = [
  "Truck",
  "Banknote",
  "CreditCard",
  "Wrench",
  "ShieldCheck",
  "BadgeCheck",
  "Ruler",
  "RotateCcw",
  "MessageCircle",
  "Users",
  "Calendar",
  "Store",
  "Star",
  "Heart",
  "Bike",
  "Zap",
  "Gift",
  "Clock",
  "MapPin",
  "Phone",
  "Award",
  "Leaf",
] as const;

export type SectionIconName = (typeof SECTION_ICONS)[number];
