/**
 * Data model for the HM Cycle commerce system.
 *
 * This frontend currently runs on sample data stored in the browser
 * (see store.ts). Every type here mirrors what the real backend API is
 * expected to return, so swapping the store for API calls later only
 * touches the store/actions layer, not the screens.
 */

export type Role = "SUPER_ADMIN" | "ADMIN";

export type ModuleKey =
  | "dashboard"
  | "products"
  | "categories"
  | "brands"
  | "inventory"
  | "locations"
  | "orders"
  | "deliveries"
  | "pos"
  | "sales"
  | "customers"
  | "coupons"
  | "reports"
  | "staff"
  | "settings"
  | "activity"
  | "website"
  | "pages"
  | "blog"
  | "seo"
  | "payments"
  | "whatsapp";

export type StaffUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** Demo only. The real backend must store a hash, never the password. */
  password: string;
  role: Role;
  /** Modules an ADMIN may open. SUPER_ADMIN always has every module. */
  modules: ModuleKey[];
  /** Shops / warehouses this user may sell or move stock from. Empty = all. */
  locationIds: string[];
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  parentId: string | null;
  active: boolean;
  sortOrder: number;
  seo?: SeoMeta;
};

export type Brand = {
  id: string;
  name: string;
  slug: string;
  logo: string;
  description: string;
  active: boolean;
  seo?: SeoMeta;
};

export type ProductStatus = "ACTIVE" | "DRAFT" | "ARCHIVED";
export type Gender = "UNISEX" | "MEN" | "WOMEN" | "BOYS" | "GIRLS";

export type ProductSpecs = {
  wheelSize: string;
  frameSize: string;
  frameMaterial: string;
  gears: string;
  brakeType: string;
  suspension: string;
  color: string;
  weightKg: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  barcode: string;
  categoryId: string;
  brandId: string;
  description: string;
  /** Selling price, GST inclusive. */
  price: number;
  /** Printed MRP (shown struck through). */
  mrp: number;
  /** Purchase cost, used for margin reports. */
  costPrice: number;
  /** GST % included in price. */
  taxRate: number;
  images: string[];
  specs: ProductSpecs;
  ageMin: number | null;
  ageMax: number | null;
  gender: Gender;
  featured: boolean;
  isNew: boolean;
  topRated: boolean;
  budget: boolean;
  lowStockThreshold: number;
  warrantyMonths: number;
  status: ProductStatus;
  seo?: SeoMeta;
  createdAt: string;
  updatedAt: string;
};

export type LocationType = "WAREHOUSE" | "GODOWN" | "SHOP";

export type Location = {
  id: string;
  name: string;
  code: string;
  type: LocationType;
  address: string;
  city: string;
  phone: string;
  manager: string;
  active: boolean;
  /** Online orders are picked from locations with this flag. */
  allowOnline: boolean;
  /** Lower number = picked first for online orders. */
  priority: number;
};

/** A floor, zone or rack area inside a location. Stock is kept per floor. */
export type Floor = {
  id: string;
  locationId: string;
  name: string;
  code: string;
  active: boolean;
};

export type StockLevel = {
  productId: string;
  floorId: string;
  qty: number;
};

export type MovementType =
  | "STOCK_IN"
  | "SALE_ONLINE"
  | "SALE_SHOP"
  | "TRANSFER_OUT"
  | "TRANSFER_IN"
  | "ADJUSTMENT"
  | "RETURN"
  | "CANCEL_RESTOCK";

export type StockMovement = {
  id: string;
  productId: string;
  locationId: string;
  floorId: string;
  type: MovementType;
  /** Positive adds stock, negative removes it. */
  qty: number;
  balanceAfter: number;
  /** Order number, invoice number, transfer or supplier reference. */
  ref: string;
  note: string;
  by: string;
  createdAt: string;
};

export type OrderStatus =
  | "PLACED"
  | "CONFIRMED"
  | "PACKED"
  | "SHIPPED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";

export type PaymentMethod =
  | "COD"
  | "ONLINE"
  | "EMI"
  | "CASH"
  | "UPI"
  | "CARD"
  | "RAZORPAY"
  | "STRIPE"
  | "PAYPAL";
export type PaymentStatus = "PENDING" | "PAID" | "REFUNDED" | "FAILED";
export type SalesChannel = "ONLINE" | "SHOP";

export type Address = {
  name: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
};

export type SavedAddress = Address & {
  id: string;
  label: string;
  isDefault: boolean;
};

export type StockAllocation = { floorId: string; qty: number };

export type OrderItem = {
  productId: string;
  name: string;
  sku: string;
  image: string;
  price: number;
  qty: number;
  /** Which floors the units were taken from. Used to restock on cancel. */
  allocations: StockAllocation[];
};

export type StatusChange = {
  status: OrderStatus;
  at: string;
  by: string;
  note: string;
};

export type TrackingEvent = {
  id: string;
  title: string;
  location: string;
  note: string;
  at: string;
};

export type Delivery = {
  partner: string;
  trackingNumber: string;
  agentName: string;
  agentPhone: string;
  expectedDate: string;
  events: TrackingEvent[];
};

export type Order = {
  id: string;
  /** ORD-xxxx for online, INV-xxxx for shop sales. */
  orderNumber: string;
  channel: SalesChannel;
  customerId: string | null;
  customer: { name: string; email: string; phone: string };
  shippingAddress: Address | null;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode: string;
  shipping: number;
  /** GST included in the total (for invoices). */
  tax: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  statusHistory: StatusChange[];
  /** Shop sales: where the sale happened. */
  locationId: string | null;
  delivery: Delivery | null;
  /** Online gateway payment details (Razorpay, Stripe, PayPal). */
  payment?: OrderPayment | null;
  notes: string;
  createdBy: string;
  createdAt: string;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** Demo only. The real backend must store a hash, never the password. */
  password: string;
  addresses: SavedAddress[];
  blocked: boolean;
  createdAt: string;
};

export type CouponType = "PERCENT" | "FLAT";

export type Coupon = {
  id: string;
  code: string;
  description: string;
  type: CouponType;
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  validFrom: string;
  validTo: string;
  usageLimit: number | null;
  used: number;
  active: boolean;
};

export type Settings = {
  storeName: string;
  supportPhone: string;
  supportEmail: string;
  gstin: string;
  address: string;
  shippingFee: number;
  freeShippingAbove: number;
  lowStockDefault: number;
  orderPrefix: string;
  invoicePrefix: string;
  deliveryPartners: string[];
};

export type ActivityLog = {
  id: string;
  userName: string;
  role: Role | "CUSTOMER" | "SYSTEM";
  action: string;
  entity: string;
  details: string;
  at: string;
};

export type Session = {
  staffId: string | null;
  customerId: string | null;
};

export type CommerceState = {
  version: number;
  staff: StaffUser[];
  categories: Category[];
  brands: Brand[];
  products: Product[];
  locations: Location[];
  floors: Floor[];
  stock: StockLevel[];
  movements: StockMovement[];
  orders: Order[];
  customers: Customer[];
  coupons: Coupon[];
  settings: Settings;
  content: SiteContent;
  payments: PaymentSettings;
  whatsapp: WhatsAppState;
  activity: ActivityLog[];
  counters: { order: number; invoice: number; tracking: number };
  session: Session;
};

/** Who is performing an action (written to logs and history). */
export type Actor = {
  name: string;
  role: ActivityLog["role"];
};

export type Result<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/* ------------------------------------------------------------------ */
/* Online payments                                                     */
/* ------------------------------------------------------------------ */

export type PaymentGatewayKey = "razorpay" | "stripe" | "paypal";

export type OrderPayment = {
  provider: PaymentGatewayKey;
  /** Razorpay order id, Stripe Checkout session id or PayPal order id. */
  providerOrderId: string;
  /** Razorpay payment id, Stripe payment intent or PayPal capture id. */
  providerPaymentId: string;
  /** Amount charged in the gateway currency (PayPal may not be INR). */
  amount: number;
  currency: string;
  paidAt: string | null;
};

export type PaymentGateway = {
  key: PaymentGatewayKey;
  enabled: boolean;
  mode: "TEST" | "LIVE";
  /** Name shown to customers at checkout. */
  displayName: string;
  description: string;
  /** Public key only: Razorpay Key ID, Stripe publishable key, PayPal client ID. Secrets never live in the browser. */
  publicKey: string;
  /** Currency sent to the gateway. */
  currency: string;
  /** For non-INR currencies: how many rupees make one unit (e.g. 84 for USD). */
  inrPerUnit: number;
  sortOrder: number;
};

export type PaymentSettings = {
  codEnabled: boolean;
  /** Cash on delivery is hidden above this order total. 0 = no limit. */
  codMaxAmount: number;
  gateways: PaymentGateway[];
};

/* ------------------------------------------------------------------ */
/* WhatsApp (Meta WhatsApp Cloud API)                                  */
/* ------------------------------------------------------------------ */

export type WaEvent =
  | "ORDER_PLACED"
  | "PAYMENT_RECEIVED"
  | "ORDER_CONFIRMED"
  | "ORDER_SHIPPED"
  | "OUT_FOR_DELIVERY"
  | "ORDER_DELIVERED"
  | "ORDER_CANCELLED";

export type WaAutomation = {
  event: WaEvent;
  enabled: boolean;
  templateName: string;
  language: string;
  /** Values for {{1}}, {{2}}... e.g. "{customer_name}", "{order_number}". */
  params: string[];
};

export type WaTemplateCategory = "UTILITY" | "MARKETING" | "AUTHENTICATION";
export type WaTemplateStatus = "APPROVED" | "PENDING" | "REJECTED" | "PAUSED";

export type WaTemplate = {
  id: string;
  name: string;
  language: string;
  category: WaTemplateCategory;
  status: WaTemplateStatus;
  header: string;
  /** Body text with {{1}}, {{2}} placeholders. */
  body: string;
  footer: string;
  buttons: string[];
};

export type WhatsAppSettings = {
  enabled: boolean;
  /** When the server has no Meta credentials, save messages as sent so the screens can be tried. */
  simulate: boolean;
  displayPhone: string;
  /** Public ids (not secret). The access token stays on the server. */
  phoneNumberId: string;
  businessAccountId: string;
  apiVersion: string;
  defaultLanguage: string;
  automations: WaAutomation[];
};

export type WaMessageStatus = "QUEUED" | "SENT" | "DELIVERED" | "READ" | "FAILED" | "RECEIVED";

export type WaMessage = {
  id: string;
  conversationId: string;
  direction: "OUT" | "IN";
  kind: "template" | "text";
  text: string;
  templateName: string;
  status: WaMessageStatus;
  error: string;
  /** Message id returned by Meta. */
  waMessageId: string;
  /** Staff name or "Automation". */
  sentBy: string;
  at: string;
};

export type WaConversation = {
  id: string;
  /** Digits only with country code, e.g. 919876543210. */
  phone: string;
  name: string;
  customerId: string | null;
  lastMessageAt: string;
  /** The customer messaged within 24h, so free text replies are allowed. */
  lastInboundAt: string | null;
  unread: number;
};

export type WhatsAppState = {
  settings: WhatsAppSettings;
  templates: WaTemplate[];
  conversations: WaConversation[];
  messages: WaMessage[];
};

/* ------------------------------------------------------------------ */
/* Website content (home page builder, pages, blog, SEO)               */
/* ------------------------------------------------------------------ */

export type FaqItem = { q: string; a: string };

export type SeoMeta = {
  title: string;
  description: string;
  keywords: string;
  ogImage: string;
  canonical: string;
  noIndex: boolean;
  /** Questions and answers: shown on the page and published as FAQPage schema (AEO). */
  faqs: FaqItem[];
};

export type ContentBlock =
  | { id: string; type: "heading"; level: 2 | 3; text: string }
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "list"; ordered: boolean; items: string[] }
  | { id: string; type: "image"; src: string; alt: string; caption: string }
  | { id: string; type: "quote"; text: string; cite: string }
  | { id: string; type: "callout"; tone: "info" | "success" | "warning"; text: string }
  | { id: string; type: "button"; label: string; href: string }
  | { id: string; type: "faq"; items: FaqItem[] }
  | { id: string; type: "table"; rows: string[][] }
  | { id: string; type: "divider" };

export type ContentBlockType = ContentBlock["type"];
export type PublishStatus = "PUBLISHED" | "DRAFT";

export type CmsPage = {
  id: string;
  title: string;
  /** Served at /<slug>. */
  slug: string;
  /** Short intro under the title. */
  excerpt: string;
  /** Where a link appears in the footer. */
  footerGroup: "legal" | "company" | "none";
  blocks: ContentBlock[];
  status: PublishStatus;
  sortOrder: number;
  seo: SeoMeta;
  createdAt: string;
  updatedAt: string;
};

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  cover: string;
  category: string;
  tags: string[];
  author: string;
  blocks: ContentBlock[];
  status: PublishStatus;
  featured: boolean;
  publishedAt: string;
  seo: SeoMeta;
  createdAt: string;
  updatedAt: string;
};

export type HomeSectionType =
  | "hero"
  | "trust"
  | "categories"
  | "offers"
  | "products"
  | "brands"
  | "promo"
  | "age"
  | "stats"
  | "why"
  | "stores"
  | "reviews"
  | "blog"
  | "video"
  | "newsletter"
  | "text"
  | "cta";

export type ProductSource =
  | "newest"
  | "featured"
  | "bestsellers"
  | "toprated"
  | "budget"
  | "discount"
  | "category"
  | "brand"
  | "manual";

export type HeroSlide = {
  id: string;
  image: string;
  eyebrow: string;
  title: string;
  text: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
};

export type PromoBanner = {
  id: string;
  image: string;
  eyebrow: string;
  title: string;
  text: string;
  buttonLabel: string;
  href: string;
};

/** Small cards used by trust, why, stats and reviews sections. */
export type SectionItem = {
  id: string;
  /** lucide icon name, e.g. "Truck", "ShieldCheck". */
  icon: string;
  /** Big number for stats, rating for reviews. */
  value: string;
  title: string;
  text: string;
};

export type HomeSection = {
  id: string;
  type: HomeSectionType;
  enabled: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  /* products */
  source: ProductSource;
  categorySlug: string;
  brandSlug: string;
  productIds: string[];
  limit: number;
  layout: "rail" | "grid";
  /* hero */
  slides: HeroSlide[];
  autoplaySeconds: number;
  /* promo */
  banners: PromoBanner[];
  /* trust, why, stats, reviews */
  items: SectionItem[];
  /* text, cta, video, newsletter */
  body: string;
  image: string;
  videoUrl: string;
  buttonLabel: string;
  buttonHref: string;
  /* look */
  background: "default" | "surface" | "accent";
};

export type PopupConfig = {
  enabled: boolean;
  image: string;
  eyebrow: string;
  title: string;
  text: string;
  couponCode: string;
  buttonLabel: string;
  buttonHref: string;
  delaySeconds: number;
  /** session: once per visit, once: only the first visit, always: every page load. */
  frequency: "session" | "once" | "always";
  showOn: "home" | "all";
};

export type AnnouncementBar = {
  enabled: boolean;
  text: string;
  link: string;
};

export type SeoSettings = {
  siteName: string;
  /** e.g. "%s | HM Cycle Surat" */
  titleTemplate: string;
  defaultTitle: string;
  defaultDescription: string;
  defaultKeywords: string;
  ogImage: string;
  siteUrl: string;
  googleVerification: string;
  /** SEO per fixed storefront route, keyed by path ("/", "/products", "/brands"...). */
  routes: Record<string, SeoMeta>;
};

export type SocialLinks = {
  instagram: string;
  facebook: string;
  youtube: string;
  whatsapp: string;
};

export type SiteContent = {
  announcement: AnnouncementBar;
  homeSections: HomeSection[];
  popup: PopupConfig;
  pages: CmsPage[];
  blogPosts: BlogPost[];
  seo: SeoSettings;
  social: SocialLinks;
};
