"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Check,
  ChevronRight,
  CreditCard,
  Heart,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";
import { formatAge, sortProducts, storeAvailability, useCatalog, type ShopProduct } from "@/commerce/catalog";
import { Gallery } from "@/components/product/Gallery";
import { useRecentlyViewed } from "@/components/product/recent";
import { Container, ProductGrid, ProductRail, SectionHeading } from "@/components/shop/Sections";
import { useAddToCart } from "@/components/shop/useAddToCart";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/wishlist";
import { mockReviews } from "@/lib/mock-data";
import { cn, formatPrice } from "@/lib/utils";

const SPEC_LABELS: { key: keyof ShopProduct["specs"]; label: string }[] = [
  { key: "wheelSize", label: "Wheel size" },
  { key: "frameSize", label: "Frame size" },
  { key: "frameMaterial", label: "Frame material" },
  { key: "gears", label: "Gears" },
  { key: "brakeType", label: "Brakes" },
  { key: "suspension", label: "Suspension" },
  { key: "color", label: "Colour" },
  { key: "weightKg", label: "Weight" },
];

const GENDER_LABEL: Record<ShopProduct["gender"], string> = {
  UNISEX: "Unisex",
  MEN: "Men",
  WOMEN: "Women",
  BOYS: "Boys",
  GIRLS: "Girls",
};

export function ProductDetail({ slug }: { slug: string }) {
  const { ready, catalog, state } = useCatalog();
  const product = catalog.bySlug.get(slug);

  if (!ready) return <DetailSkeleton />;
  if (!product) {
    return (
      <Container className="pb-24 pt-16 text-center">
        <h1 className="text-2xl font-semibold text-white">Product not found</h1>
        <p className="mt-3 text-sm text-white/55">This product may have been removed or is no longer on sale.</p>
        <Link href="/products" className="mt-6 inline-block rounded-full bg-accent px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] text-black">
          Browse all products
        </Link>
      </Container>
    );
  }
  return <ProductView key={product.id} product={product} products={catalog.products} state={state} />;
}

function ProductView({
  product,
  products,
  state,
}: {
  product: ShopProduct;
  products: ShopProduct[];
  state: ReturnType<typeof useCatalog>["state"];
}) {
  const router = useRouter();
  const addToCart = useAddToCart();
  const { items } = useCart();
  const { has, toggle } = useWishlist();
  const { ids: recentIds, remember } = useRecentlyViewed();
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const [shared, setShared] = useState(false);
  const [tab, setTab] = useState<"description" | "specs" | "reviews">("description");

  // Recording a visit writes to browser storage (an external system).
  useEffect(() => {
    remember(product.id);
  }, [product.id, remember]);

  const inCart = items.find((i) => i.productId === product.id)?.quantity ?? 0;
  const maxQty = Math.max(0, product.stock - inCart);
  const quantity = Math.min(Math.max(1, qty), Math.max(1, maxQty));
  const saved = has(product.id);
  const settings = state.settings;
  const subCategory = product.category.id !== product.rootCategory.id ? product.category : null;

  const stores = useMemo(() => storeAvailability(state, product.id), [state, product.id]);
  const related = useMemo(
    () => sortProducts(products.filter((p) => p.rootCategory.id === product.rootCategory.id && p.id !== product.id), "popular").slice(0, 4),
    [products, product],
  );
  const fromBrand = useMemo(
    () => (product.brand ? products.filter((p) => p.brand?.id === product.brand?.id && p.id !== product.id && !related.includes(p)).slice(0, 4) : []),
    [products, product, related],
  );
  const recent = useMemo(
    () => recentIds.filter((id) => id !== product.id).map((id) => products.find((p) => p.id === id)).filter((p): p is ShopProduct => !!p),
    [recentIds, products, product.id],
  );
  const reviews = mockReviews.filter((r) => r.product.slug === product.slug);
  const specs = [
    ...SPEC_LABELS.filter(({ key }) => product.specs[key]).map(({ key, label }) => ({
      label,
      value: key === "weightKg" ? `${product.specs[key]} kg` : product.specs[key],
    })),
    { label: "Brand", value: product.brand?.name ?? "—" },
    { label: "Category", value: subCategory ? `${product.rootCategory.name} › ${subCategory.name}` : product.category.name },
    ...(formatAge(product.ageMin, product.ageMax) ? [{ label: "Suitable for", value: formatAge(product.ageMin, product.ageMax) }] : []),
    { label: "Gender", value: GENDER_LABEL[product.gender] },
    { label: "Warranty", value: product.warrantyMonths ? `${product.warrantyMonths} months` : "—" },
    { label: "SKU", value: product.sku },
  ];

  const add = () => {
    const result = addToCart(product, quantity);
    setError(result ?? "");
    if (!result) {
      setAdded(true);
      setQty(1);
      setTimeout(() => setAdded(false), 2000);
    }
    return !result;
  };

  const buyNow = () => {
    if (inCart > 0 || add()) router.push("/checkout");
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    } catch {
      // Share sheet closed or clipboard blocked: nothing to do.
    }
  };

  return (
    <div className="pb-32 lg:pb-16">
      <Container className="pt-6 sm:pt-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1 text-xs text-white/45">
          <Link href="/" className="hover:text-accent">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/categories/${product.rootCategory.slug}`} className="hover:text-accent">{product.rootCategory.name}</Link>
          {subCategory && (
            <>
              <ChevronRight className="h-3 w-3" />
              <Link href={`/categories/${subCategory.slug}`} className="hover:text-accent">{subCategory.name}</Link>
            </>
          )}
          <ChevronRight className="h-3 w-3" />
          <span className="line-clamp-1 text-white/70">{product.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <Gallery
            key={product.images.join("|")}
            images={product.images.length ? product.images : [product.image]}
            alt={product.name}
            badge={product.discount > 0 ? <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-black">{product.discount}% OFF</span> : undefined}
          />

          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {product.brand && (
                  <Link href={`/brands/${product.brand.slug}`} className="text-xs font-semibold uppercase tracking-[0.25em] text-accent hover:text-white">
                    {product.brand.name}
                  </Link>
                )}
                <h1 className="mt-2 text-2xl font-semibold leading-tight text-white sm:text-3xl">{product.name}</h1>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => toggle(product.id)}
                  aria-pressed={saved}
                  aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white hover:border-accent"
                >
                  <Heart className={cn("h-4 w-4", saved && "fill-accent text-accent")} />
                </button>
                <button
                  type="button"
                  onClick={share}
                  aria-label="Share"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white hover:border-accent"
                >
                  {shared ? <Check className="h-4 w-4 text-accent" /> : <Share2 className="h-4 w-4" />}
                </button>
              </div>
            </div>
            {shared && <p className="mt-1 text-right text-xs text-accent">Link copied</p>}

            <div className="mt-3 flex flex-wrap gap-2">
              {formatAge(product.ageMin, product.ageMax) && (
                <span className="rounded-full border border-accent/30 bg-accent-dim px-2.5 py-1 text-[11px] font-medium text-accent">
                  {formatAge(product.ageMin, product.ageMax)}
                </span>
              )}
              {product.isNew && <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-black">New arrival</span>}
              {product.topRated && <span className="rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-white/70">Top rated</span>}
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-surface p-5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-3xl font-semibold text-white">{formatPrice(product.price)}</span>
                {product.discount > 0 && <span className="text-base text-white/40 line-through">MRP {formatPrice(product.mrp)}</span>}
              </div>
              {product.discount > 0 && (
                <p className="mt-1 text-sm font-medium text-accent">
                  You save {formatPrice(product.mrp - product.price)} ({product.discount}%)
                </p>
              )}
              <p className="mt-1 text-xs text-white/45">Inclusive of all taxes</p>

              <p className={cn("mt-4 flex items-center gap-2 text-sm font-medium", !product.inStock ? "text-red-300" : product.lowStock ? "text-amber-300" : "text-emerald-300")}>
                <span className={cn("h-2 w-2 rounded-full", !product.inStock ? "bg-red-400" : product.lowStock ? "bg-amber-400" : "bg-emerald-400")} />
                {!product.inStock ? "Out of stock" : product.lowStock ? `Only ${product.stock} left. Order soon` : "In stock, ready to ship"}
              </p>

              {product.inStock && (
                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center justify-between rounded-full border border-white/15 sm:w-36">
                    <button
                      type="button"
                      onClick={() => setQty(quantity - 1)}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      className="flex h-11 w-11 items-center justify-center text-white disabled:opacity-30"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="text-sm font-semibold text-white" aria-live="polite">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQty(quantity + 1)}
                      disabled={quantity >= maxQty}
                      aria-label="Increase quantity"
                      className="flex h-11 w-11 items-center justify-center text-white disabled:opacity-30"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid flex-1 grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={add}
                      disabled={maxQty === 0}
                      className="flex items-center justify-center gap-2 rounded-full border border-white/20 py-3 text-xs font-bold uppercase tracking-wider text-white hover:border-accent hover:text-accent disabled:opacity-40"
                    >
                      {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                      {added ? "Added" : "Add to cart"}
                    </button>
                    <button
                      type="button"
                      onClick={buyNow}
                      className="rounded-full bg-accent py-3 text-xs font-bold uppercase tracking-wider text-black hover:bg-white"
                    >
                      Buy now
                    </button>
                  </div>
                </div>
              )}
              {inCart > 0 && (
                <p className="mt-3 text-xs text-white/50">
                  {inCart} already in your cart · <Link href="/cart" className="text-accent hover:underline">View cart</Link>
                </p>
              )}
              {error && <p className="mt-3 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-200">{error}</p>}
            </div>

            <DeliveryCheck freeAbove={settings.freeShippingAbove} fee={settings.shippingFee} price={product.price} />

            <ul className="mt-5 grid grid-cols-2 gap-3 text-xs text-white/70">
              <Highlight icon={ShieldCheck} text={product.warrantyMonths ? `${product.warrantyMonths} months warranty` : "Brand warranty"} />
              <Highlight icon={Truck} text={settings.freeShippingAbove > 0 ? `Free delivery above ${formatPrice(settings.freeShippingAbove)}` : "Fast delivery"} />
              <Highlight icon={RotateCcw} text="Easy 7-day returns" />
              <Highlight icon={CreditCard} text="COD, UPI, cards & EMI" />
            </ul>

            {stores.length > 0 && (
              <div className="mt-5 rounded-2xl border border-white/10 bg-surface p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Store className="h-4 w-4 text-accent" /> Available in our stores
                </h2>
                <ul className="mt-3 divide-y divide-white/5">
                  {stores.map(({ location, qty: units }) => (
                    <li key={location.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-white">{location.name}</p>
                        <p className="flex items-center gap-1 text-xs text-white/45">
                          <MapPin className="h-3 w-3" /> {location.city}
                          {location.phone && (
                            <>
                              {" · "}
                              <a href={`tel:${location.phone.replace(/\s/g, "")}`} className="hover:text-accent">{location.phone}</a>
                            </>
                          )}
                        </p>
                      </div>
                      <span className={cn("shrink-0 text-xs font-medium", units > 0 ? "text-emerald-300" : "text-white/40")}>
                        {units > 0 ? "In stock" : "Out of stock"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <section className="mt-12">
          <div className="flex gap-1 overflow-x-auto border-b border-white/10">
            {(
              [
                ["description", "Description"],
                ["specs", "Specifications"],
                ...(reviews.length ? [["reviews", `Reviews (${reviews.length})`]] : []),
              ] as [typeof tab, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                className={cn(
                  "shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition",
                  tab === value ? "border-accent text-white" : "border-transparent text-white/50 hover:text-white",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="py-6">
            {tab === "description" && (
              <p className="max-w-3xl whitespace-pre-line leading-relaxed text-white/70">{product.description || "No description yet."}</p>
            )}
            {tab === "specs" && (
              <dl className="grid max-w-3xl overflow-hidden rounded-2xl border border-white/10 sm:grid-cols-2">
                {specs.map(({ label, value }) => (
                  <div key={label} className="flex justify-between gap-4 border-b border-white/5 px-4 py-3 text-sm sm:odd:border-r">
                    <dt className="text-white/50">{label}</dt>
                    <dd className="text-right font-medium text-white">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {tab === "reviews" && (
              <ul className="grid max-w-3xl gap-4">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-2xl border border-white/10 bg-surface p-5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-white">{r.author}</p>
                      <p className="text-sm text-accent" aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}<span className="text-white/20">{"★".repeat(5 - r.rating)}</span></p>
                    </div>
                    {r.title && <p className="mt-2 text-sm font-medium text-white/85">{r.title}</p>}
                    <p className="mt-1 text-sm text-white/60">{r.content}</p>
                    <p className="mt-2 flex items-center gap-1 text-xs text-white/40"><BadgeCheck className="h-3.5 w-3.5 text-accent" /> Verified buyer</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {related.length > 0 && (
          <section className="mt-6">
            <SectionHeading title="You may also like" href={`/categories/${product.rootCategory.slug}`} linkLabel={`All ${product.rootCategory.name}`} />
            <ProductGrid products={related} />
          </section>
        )}
        {fromBrand.length > 0 && product.brand && (
          <section className="mt-14">
            <SectionHeading title={`More from ${product.brand.name}`} href={`/brands/${product.brand.slug}`} />
            <ProductRail products={fromBrand} />
          </section>
        )}
        {recent.length > 0 && (
          <section className="mt-14">
            <SectionHeading title="Recently viewed" />
            <ProductRail products={recent.slice(0, 4)} />
          </section>
        )}
      </Container>

      {product.inStock && (
        <div className="fixed inset-x-0 bottom-16 z-40 border-t border-white/10 bg-black/95 px-4 py-3 backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-white/50">{product.name}</p>
              <p className="text-lg font-semibold text-white">{formatPrice(product.price)}</p>
            </div>
            <button
              type="button"
              onClick={add}
              disabled={maxQty === 0}
              className="flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-xs font-bold uppercase tracking-wider text-black disabled:opacity-40"
            >
              {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
              {maxQty === 0 ? "In cart" : added ? "Added" : "Add to cart"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Highlight({ icon: Icon, text }: { icon: typeof Truck; text: string }) {
  return (
    <li className="flex items-center gap-2 rounded-xl border border-white/10 bg-surface px-3 py-2.5">
      <Icon className="h-4 w-4 shrink-0 text-accent" />
      <span>{text}</span>
    </li>
  );
}

function DeliveryCheck({ freeAbove, fee, price }: { freeAbove: number; fee: number; price: number }) {
  const [pincode, setPincode] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode)) {
      setResult({ ok: false, text: "Enter a valid 6 digit pincode" });
      return;
    }
    const fmt = (days: number) =>
      new Date(Date.now() + days * 86_400_000).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    setResult({ ok: true, text: `Delivery by ${fmt(3)} – ${fmt(5)}` });
  };

  return (
    <div className="mt-5 rounded-2xl border border-white/10 bg-surface p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <Truck className="h-4 w-4 text-accent" /> Check delivery
      </h2>
      <form onSubmit={check} className="mt-3 flex gap-2">
        <input
          value={pincode}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          placeholder="Enter pincode"
          aria-label="Pincode"
          className="min-w-0 flex-1 rounded-full border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-accent"
        />
        <button type="submit" className="rounded-full border border-white/20 px-5 text-xs font-bold uppercase tracking-wider text-white hover:border-accent hover:text-accent">
          Check
        </button>
      </form>
      {result && (
        <div className={cn("mt-3 text-sm", result.ok ? "text-white" : "text-red-300")}>
          <p className={cn(result.ok && "font-medium text-emerald-300")}>{result.text}</p>
          {result.ok && (
            <p className="mt-1 text-xs text-white/50">
              {freeAbove > 0 && price >= freeAbove
                ? "Free delivery on this product"
                : fee > 0
                  ? `Delivery ${formatPrice(fee)}${freeAbove > 0 ? `, free on orders above ${formatPrice(freeAbove)}` : ""}`
                  : "Free delivery"}
              {" · Cash on delivery available"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <Container className="pb-24 pt-6 sm:pt-8">
      <div className="mb-5 h-3 w-48 animate-pulse rounded bg-white/10" />
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="aspect-square animate-pulse rounded-3xl bg-white/5" />
        <div className="space-y-4">
          <div className="h-3 w-24 animate-pulse rounded bg-white/10" />
          <div className="h-8 w-3/4 animate-pulse rounded bg-white/10" />
          <div className="h-40 animate-pulse rounded-2xl bg-white/5" />
          <div className="h-28 animate-pulse rounded-2xl bg-white/5" />
        </div>
      </div>
    </Container>
  );
}
