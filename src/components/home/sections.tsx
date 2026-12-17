"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BadgeCheck,
  Banknote,
  Bike,
  Calendar,
  Check,
  Clock,
  Copy,
  CreditCard,
  Gift,
  Heart,
  Leaf,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Play,
  Quote,
  RotateCcw,
  Ruler,
  Send,
  ShieldCheck,
  Star,
  Store,
  Truck,
  Users,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { Catalog } from "@/commerce/catalog";
import { sectionHref, sectionProducts } from "@/commerce/content-products";
import { ensureWaConversation } from "@/commerce/actions";
import type { CommerceState, HomeSection } from "@/commerce/types";
import { HeroSlider } from "@/components/home/HeroSlider";
import { CountUp, Reveal, Stagger, StaggerItem } from "@/components/home/motion";
import { ProductImage } from "@/components/shop/ProductImage";
import { Container, ProductGrid, ProductRail } from "@/components/shop/Sections";
import { AGE_GROUPS, productMatchesAgeGroup } from "@/lib/age-groups";
import { CATEGORY_IMAGES, brandImage } from "@/lib/images";
import { cn, formatPrice } from "@/lib/utils";

export type SectionProps = {
  section: HomeSection;
  catalog: Catalog;
  state: CommerceState;
  ready: boolean;
};

const ICONS: Record<string, LucideIcon> = {
  Truck,
  Banknote,
  CreditCard,
  Wrench,
  ShieldCheck,
  BadgeCheck,
  Ruler,
  RotateCcw,
  MessageCircle,
  Users,
  Calendar,
  Store,
  Star,
  Heart,
  Bike,
  Zap,
  Gift,
  Clock,
  MapPin,
  Phone,
  Award,
  Leaf,
};

function Icon({ name, className }: { name: string; className?: string }) {
  const Component = ICONS[name] ?? Star;
  return <Component className={className} />;
}

const SWIPE_ROW =
  "-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

/* ------------------------------------------------------------------ */
/* Layout helpers                                                      */
/* ------------------------------------------------------------------ */

function isAccent(section: HomeSection) {
  return section.background === "accent";
}

/** Section band: background, spacing and container. */
function Shell({ section, children, className, tight }: { section: HomeSection; children: ReactNode; className?: string; tight?: boolean }) {
  return (
    <section
      className={cn(
        section.background === "surface" && "border-y border-white/10 bg-surface",
        section.background === "accent" && "bg-accent text-black",
        tight ? "py-8 sm:py-10" : "py-12 sm:py-16",
        className,
      )}
    >
      <Container>{children}</Container>
    </section>
  );
}

function Heading({
  section,
  href,
  linkLabel = "View all",
  center,
}: {
  section: HomeSection;
  href?: string;
  linkLabel?: string;
  center?: boolean;
}) {
  const accent = isAccent(section);
  if (!section.title && !section.eyebrow && !section.subtitle) return null;
  return (
    <Reveal className={cn("mb-6 flex items-end justify-between gap-4 sm:mb-8", center && "flex-col items-center text-center")}>
      <div className="min-w-0">
        {section.eyebrow && (
          <p className={cn("text-[11px] font-semibold uppercase tracking-[0.3em]", accent ? "text-black/60" : "text-accent")}>{section.eyebrow}</p>
        )}
        {section.title && (
          <h2 className={cn("mt-2 text-2xl font-semibold tracking-tight sm:text-3xl lg:text-4xl", accent ? "text-black" : "text-white")}>
            {section.title}
          </h2>
        )}
        {section.subtitle && (
          <p className={cn("mt-2 max-w-xl text-sm sm:text-base", accent ? "text-black/70" : "text-white/55", center && "mx-auto")}>
            {section.subtitle}
          </p>
        )}
      </div>
      {href && !center && (
        <Link
          href={href}
          className={cn(
            "group inline-flex min-h-10 shrink-0 items-center gap-1 text-xs font-semibold uppercase tracking-wider",
            accent ? "text-black" : "text-accent hover:text-white",
          )}
        >
          {linkLabel} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
        </Link>
      )}
    </Reveal>
  );
}

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-white/5", className)} />;
}

function currentIso() {
  return new Date().toISOString();
}

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

export function HeroSection({ section }: SectionProps) {
  const slides = section.slides.filter((s) => s.image || s.title);
  if (!slides.length) return null;
  return <HeroSlider slides={slides} autoplaySeconds={section.autoplaySeconds} />;
}

export function TrustSection({ section }: SectionProps) {
  if (!section.items.length) return null;
  return (
    <div className={cn("border-b border-white/10", isAccent(section) ? "bg-accent text-black" : "bg-surface")}>
      <Container>
        <Stagger className="grid grid-cols-2 gap-x-4 gap-y-5 py-5 sm:py-6 lg:grid-cols-4">
          {section.items.map((item) => (
            <StaggerItem key={item.id} className="flex items-start gap-3">
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  isAccent(section) ? "bg-black/10 text-black" : "bg-accent/10 text-accent",
                )}
              >
                <Icon name={item.icon} className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className={cn("text-xs font-semibold sm:text-sm", isAccent(section) ? "text-black" : "text-white")}>{item.title}</p>
                {item.text && <p className={cn("text-[11px] sm:text-xs", isAccent(section) ? "text-black/60" : "text-white/45")}>{item.text}</p>}
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </div>
  );
}

export function CategoriesSection({ section, catalog, ready }: SectionProps) {
  const categories = catalog.topCategories.filter((c) => c.productCount > 0);
  if (ready && !categories.length) return null;
  return (
    <Shell section={section}>
      <Heading section={section} href="/products" linkLabel="All products" />
      {ready ? (
        <Stagger className={cn(SWIPE_ROW, "sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-6")}>
          {categories.map((c) => (
            <StaggerItem key={c.id} className="w-36 shrink-0 snap-start sm:w-auto">
              <Link
                href={`/categories/${c.slug}`}
                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 bg-surface transition duration-300 hover:-translate-y-1 hover:border-accent/50"
              >
                <ProductImage src={c.image || CATEGORY_IMAGES[c.slug] || ""} alt="" className="transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                  <p className="text-sm font-semibold leading-tight text-white group-hover:text-accent sm:text-base">{c.name}</p>
                  <p className="mt-0.5 text-[11px] text-white/60">
                    {c.productCount} product{c.productCount === 1 ? "" : "s"}
                  </p>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <div className="-mx-5 flex gap-3 overflow-hidden px-5 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/5] w-36 shrink-0 sm:w-auto" />
          ))}
        </div>
      )}
    </Shell>
  );
}

export function OffersSection({ section, state, ready }: SectionProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const coupons = useMemo(() => {
    if (!ready) return [];
    const now = currentIso();
    return state.coupons.filter(
      (c) => c.active && c.validFrom <= now && now <= c.validTo && (c.usageLimit === null || c.used < c.usageLimit),
    );
  }, [ready, state.coupons]);

  if (!ready) {
    return (
      <Shell section={section} tight>
        <Skeleton className="h-36" />
      </Shell>
    );
  }
  if (!coupons.length) return null;

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied((c) => (c === code ? null : c)), 2000);
    } catch {
      setCopied(null);
    }
  };

  return (
    <Shell section={section} tight>
      <Reveal className="relative overflow-hidden rounded-3xl border border-accent/30 bg-gradient-to-br from-accent/15 via-accent-dim to-transparent p-5 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">
            <Gift className="h-4 w-4" /> {section.eyebrow || "Offers for you"}
          </p>
          {section.title && <h2 className="mt-2 text-xl font-semibold text-white sm:text-2xl">{section.title}</h2>}
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {coupons.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-white/20 bg-black/50 p-4">
                <div className="min-w-0">
                  <p className="font-mono text-lg font-bold tracking-wider text-white">{c.code}</p>
                  <p className="mt-0.5 text-xs text-white/65">{c.description}</p>
                  {c.minOrder > 0 && <p className="mt-0.5 text-[11px] text-white/40">On orders above {formatPrice(c.minOrder)}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => copy(c.code)}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-white"
                >
                  {copied === c.code ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied === c.code ? "Copied" : "Copy"}
                </button>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </Shell>
  );
}

export function ProductsSection({ section, catalog, ready }: SectionProps) {
  const products = useMemo(() => sectionProducts(catalog, section), [catalog, section]);
  if (ready && !products.length) return null;
  return (
    <Shell section={section}>
      <Heading section={section} href={section.source === "manual" ? undefined : sectionHref(section)} />
      <Reveal>
        {section.layout === "grid" ? (
          <ProductGrid products={products} ready={ready} skeletons={Math.min(8, section.limit || 8)} />
        ) : (
          <ProductRail products={products} ready={ready} />
        )}
      </Reveal>
    </Shell>
  );
}

export function BrandsSection({ section, catalog, ready }: SectionProps) {
  const brands = catalog.brands.filter((b) => b.productCount > 0).sort((a, b) => b.productCount - a.productCount);
  if (ready && !brands.length) return null;
  return (
    <Shell section={section}>
      <Heading section={section} href="/brands" linkLabel="All brands" />
      {ready ? (
        <>
          {/* Moving strip of brand names. */}
          <div className="relative -mx-5 mb-6 overflow-hidden border-y border-white/10 py-4 sm:mx-0 sm:rounded-2xl sm:border">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-background to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-background to-transparent" />
            <div className="hm-marquee flex w-max items-center">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex items-center" aria-hidden={copy === 1}>
                  {[...brands, ...brands].map((b, i) => (
                    <Link
                      key={`${copy}-${b.id}-${i}`}
                      href={`/brands/${b.slug}`}
                      tabIndex={copy === 1 ? -1 : undefined}
                      className="flex items-center gap-6 px-6 text-xl font-semibold uppercase tracking-[0.2em] text-white/30 transition hover:text-accent sm:text-2xl"
                    >
                      {b.name}
                      <span className="h-1.5 w-1.5 rounded-full bg-accent/60" />
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <Stagger className={cn(SWIPE_ROW, "sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4")}>
            {brands.map((b) => (
              <StaggerItem key={b.id} className="w-44 shrink-0 snap-start sm:w-auto">
                <Link
                  href={`/brands/${b.slug}`}
                  className="group relative block h-28 overflow-hidden rounded-2xl border border-white/10 transition duration-300 hover:-translate-y-1 hover:border-accent/50 sm:h-36"
                >
                  <ProductImage src={brandImage(b.slug)} alt="" className="opacity-50 transition duration-700 group-hover:scale-110 group-hover:opacity-70" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold text-white group-hover:text-accent">{b.name}</p>
                      <p className="text-xs text-white/60">
                        {b.productCount} product{b.productCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    <ArrowUpRight className="h-5 w-5 shrink-0 text-white/50 transition group-hover:text-accent" />
                  </div>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        </>
      ) : (
        <div className="-mx-5 flex gap-3 overflow-hidden px-5 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-28 w-44 shrink-0 sm:h-36 sm:w-auto" />
          ))}
        </div>
      )}
    </Shell>
  );
}

export function PromoSection({ section }: SectionProps) {
  const banners = section.banners;
  if (!banners.length) return null;
  return (
    <Shell section={section} tight>
      {(section.title || section.eyebrow) && <Heading section={section} />}
      <Stagger className={cn("grid gap-4", banners.length === 2 && "md:grid-cols-2", banners.length >= 3 && "md:grid-cols-2 lg:grid-cols-3")}>
        {banners.map((b) => (
          <StaggerItem key={b.id}>
            <Link
              href={b.href || "/products"}
              className="group relative flex min-h-64 overflow-hidden rounded-3xl border border-white/10 bg-surface-elevated sm:min-h-80"
            >
              <div className="absolute inset-0">
                <ProductImage src={b.image} alt="" className="transition duration-700 group-hover:scale-105" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-transparent" />
              <div className="relative flex flex-col justify-end p-6 sm:p-8">
                {b.eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">{b.eyebrow}</p>}
                <h3 className="mt-2 max-w-xs text-2xl font-semibold text-white sm:text-3xl">{b.title}</h3>
                {b.text && <p className="mt-2 max-w-xs text-sm text-white/70">{b.text}</p>}
                {b.buttonLabel && (
                  <span className="mt-5 inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full bg-accent px-5 text-xs font-bold uppercase tracking-wider text-black transition group-hover:bg-white">
                    {b.buttonLabel} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </span>
                )}
              </div>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </Shell>
  );
}

export function AgeSection({ section, catalog, ready }: SectionProps) {
  const withAge = catalog.products.filter((p) => p.ageMin !== null || p.ageMax !== null);
  return (
    <Shell section={section}>
      <Heading section={section} href="/shop-by-age" linkLabel="Shop by age" />
      <Stagger className={cn(SWIPE_ROW, "sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-6")}>
        {AGE_GROUPS.map((g) => {
          const count = withAge.filter((p) => productMatchesAgeGroup(p, g)).length;
          return (
            <StaggerItem key={g.id} className="w-40 shrink-0 snap-start sm:w-auto">
              <Link
                href={`/shop-by-age?group=${g.id}`}
                className="group flex h-full flex-col rounded-2xl border border-white/10 bg-surface-elevated p-4 transition duration-300 hover:-translate-y-1 hover:border-accent/50"
              >
                <span className="text-3xl" aria-hidden>
                  {g.emoji}
                </span>
                <p className="mt-3 text-base font-semibold text-white group-hover:text-accent">{g.label}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent/80">{g.shortLabel}</p>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-white/50">{g.description}</p>
                <p className="mt-3 text-[11px] text-white/40">{ready ? `${count} product${count === 1 ? "" : "s"}` : "\u00a0"}</p>
              </Link>
            </StaggerItem>
          );
        })}
      </Stagger>
    </Shell>
  );
}

export function StatsSection({ section }: SectionProps) {
  if (!section.items.length) return null;
  const accent = isAccent(section);
  return (
    <Shell section={section}>
      <Heading section={section} center />
      <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {section.items.map((item) => (
          <StaggerItem
            key={item.id}
            className={cn(
              "relative overflow-hidden rounded-2xl border p-5 text-center sm:p-6",
              accent ? "border-black/10 bg-black/5" : "border-white/10 bg-black/40",
            )}
          >
            <Icon name={item.icon} className={cn("mx-auto h-6 w-6", accent ? "text-black/70" : "text-accent")} />
            <CountUp
              value={item.value || "0"}
              className={cn("mt-3 block text-3xl font-bold tracking-tight sm:text-5xl", accent ? "text-black" : "text-white")}
            />
            <p className={cn("mt-2 text-sm font-semibold", accent ? "text-black" : "text-white")}>{item.title}</p>
            {item.text && <p className={cn("mt-1 text-xs", accent ? "text-black/60" : "text-white/50")}>{item.text}</p>}
          </StaggerItem>
        ))}
      </Stagger>
    </Shell>
  );
}

export function WhySection({ section }: SectionProps) {
  if (!section.items.length) return null;
  const accent = isAccent(section);
  return (
    <Shell section={section}>
      <Heading section={section} />
      <Stagger className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {section.items.map((item) => (
          <StaggerItem key={item.id}>
            <div
              className={cn(
                "group h-full rounded-2xl border p-5 transition duration-300 hover:-translate-y-1 sm:p-6",
                accent ? "border-black/10 bg-black/5" : "border-white/10 bg-surface-elevated hover:border-accent/40",
              )}
            >
              <span
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-xl transition",
                  accent ? "bg-black text-accent" : "bg-accent/10 text-accent group-hover:bg-accent group-hover:text-black",
                )}
              >
                <Icon name={item.icon} className="h-5 w-5" />
              </span>
              <p className={cn("mt-4 text-base font-semibold", accent ? "text-black" : "text-white")}>{item.title}</p>
              {item.text && <p className={cn("mt-1.5 text-sm leading-relaxed", accent ? "text-black/65" : "text-white/55")}>{item.text}</p>}
            </div>
          </StaggerItem>
        ))}
      </Stagger>
    </Shell>
  );
}

export function StoresSection({ section, state, ready }: SectionProps) {
  const shops = state.locations.filter((l) => l.active && l.type === "SHOP");
  if (ready && !shops.length) return null;
  return (
    <Shell section={section}>
      <Heading section={section} href="/contact" linkLabel="Contact us" />
      {ready ? (
        <Stagger className="grid gap-4 md:grid-cols-2">
          {shops.map((shop) => (
            <StaggerItem key={shop.id}>
              <div className="flex h-full flex-col justify-between gap-5 rounded-3xl border border-white/10 bg-surface-elevated p-5 sm:p-6">
                <div className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-black">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold text-white">{shop.name}</p>
                    <p className="mt-1 text-sm text-white/55">
                      {shop.address}, {shop.city}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-white/40">
                      <Clock className="h-3.5 w-3.5" /> Open every day, 10am to 8:30pm
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {shop.phone && (
                    <a
                      href={`tel:${shop.phone.replace(/\s/g, "")}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/15 px-4 text-xs font-semibold text-white transition hover:border-accent hover:text-accent"
                    >
                      <Phone className="h-3.5 w-3.5" /> {shop.phone}
                    </a>
                  )}
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`HM Cycle ${shop.name}, ${shop.address}, ${shop.city}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-semibold text-white transition hover:bg-accent hover:text-black"
                  >
                    <Navigation className="h-3.5 w-3.5" /> Directions
                  </a>
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      )}
    </Shell>
  );
}

export function ReviewsSection({ section }: SectionProps) {
  if (!section.items.length) return null;
  return (
    <Shell section={section}>
      <Heading section={section} />
      <Stagger className={cn(SWIPE_ROW, "sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4")}>
        {section.items.map((r) => {
          const rating = Math.max(0, Math.min(5, Math.round(Number(r.value) || 5)));
          return (
            <StaggerItem key={r.id} className="w-[82%] shrink-0 snap-start sm:w-auto">
              <figure className="flex h-full flex-col rounded-2xl border border-white/10 bg-surface-elevated p-5 sm:p-6">
                <Quote className="h-6 w-6 text-accent/60" />
                <div className="mt-3 flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} className={cn("h-4 w-4", i < rating ? "fill-accent text-accent" : "text-white/20")} />
                  ))}
                </div>
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-white/75">“{r.text}”</blockquote>
                <figcaption className="mt-4 flex items-center gap-3 border-t border-white/10 pt-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
                    {r.title.trim().charAt(0).toUpperCase() || "?"}
                  </span>
                  <span className="text-sm font-medium text-white">{r.title}</span>
                </figcaption>
              </figure>
            </StaggerItem>
          );
        })}
      </Stagger>
    </Shell>
  );
}

function formatPostDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(d);
}

export function BlogSection({ section, state, ready }: SectionProps) {
  const posts = state.content.blogPosts
    .filter((p) => p.status === "PUBLISHED")
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, Math.max(1, section.limit || 3));
  if (ready && !posts.length) return null;
  return (
    <Shell section={section}>
      <Heading section={section} href="/blog" linkLabel="All posts" />
      {ready ? (
        <Stagger className={cn(SWIPE_ROW, "md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0")}>
          {posts.map((post) => (
            <StaggerItem key={post.id} className="w-[82%] shrink-0 snap-start md:w-auto">
              <Link
                href={`/blog/${post.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface-elevated transition duration-300 hover:-translate-y-1 hover:border-white/25"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-surface">
                  <ProductImage src={post.cover} alt={post.title} className="transition duration-700 group-hover:scale-105" />
                  {post.category && (
                    <span className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-accent backdrop-blur">
                      {post.category}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <time className="text-xs text-white/40">{formatPostDate(post.publishedAt)}</time>
                  <h3 className="mt-2 text-base font-semibold leading-snug text-white group-hover:text-accent sm:text-lg">{post.title}</h3>
                  <p className="mt-2 line-clamp-2 flex-1 text-sm text-white/55">{post.excerpt}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-accent">
                    Read more <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      )}
    </Shell>
  );
}

/** YouTube video id from a watch, short, embed or youtu.be link. */
function youtubeId(url: string) {
  const match = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return match ? match[1] : null;
}

export function VideoSection({ section }: SectionProps) {
  const [playing, setPlaying] = useState(false);
  const id = youtubeId(section.videoUrl || "");
  if (!id) return null;
  return (
    <Shell section={section}>
      <Heading section={section} />
      <Reveal className="relative aspect-video overflow-hidden rounded-3xl border border-white/10 bg-black">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={section.title || "Video"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0" aria-label={`Play video: ${section.title || "video"}`}>
            <ProductImage src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="opacity-80 transition duration-700 group-hover:scale-105" />
            <span className="absolute inset-0 bg-black/30" />
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent text-black shadow-2xl transition group-hover:scale-110 sm:h-20 sm:w-20">
              <Play className="ml-1 h-7 w-7 fill-black sm:h-8 sm:w-8" />
            </span>
          </button>
        )}
      </Reveal>
    </Shell>
  );
}

export function NewsletterSection({ section }: SectionProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const accent = isAccent(section);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (!/^\d{10}$/.test(digits)) return setError("Enter a 10-digit mobile number");
    if (!consent) return setError("Please agree to receive messages on WhatsApp");
    setError("");
    ensureWaConversation(digits, name.trim());
    setDone(true);
  };

  const input = cn(
    "min-h-12 w-full rounded-full border px-5 text-sm outline-none transition",
    accent
      ? "border-black/20 bg-white/60 text-black placeholder:text-black/50 focus:border-black"
      : "border-white/15 bg-black/40 text-white placeholder:text-white/40 focus:border-accent",
  );

  return (
    <Shell section={section}>
      <Reveal
        className={cn(
          "relative overflow-hidden rounded-3xl border p-6 sm:p-10",
          accent ? "border-black/10 bg-black/5" : "border-white/10 bg-gradient-to-br from-surface-elevated to-black",
        )}
      >
        {!accent && <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/15 blur-3xl" />}
        <div className="relative grid gap-6 lg:grid-cols-2 lg:items-center">
          <div>
            <span className={cn("flex h-12 w-12 items-center justify-center rounded-2xl", accent ? "bg-black text-accent" : "bg-accent text-black")}>
              <MessageCircle className="h-6 w-6" />
            </span>
            {section.eyebrow && (
              <p className={cn("mt-4 text-[11px] font-semibold uppercase tracking-[0.3em]", accent ? "text-black/60" : "text-accent")}>{section.eyebrow}</p>
            )}
            <h2 className={cn("mt-2 text-2xl font-semibold tracking-tight sm:text-3xl", accent ? "text-black" : "text-white")}>
              {section.title || "Get offers on WhatsApp"}
            </h2>
            {section.subtitle && <p className={cn("mt-2 text-sm", accent ? "text-black/70" : "text-white/55")}>{section.subtitle}</p>}
          </div>
          {done ? (
            <div className={cn("flex items-center gap-3 rounded-2xl p-5", accent ? "bg-black text-accent" : "bg-accent/10 text-accent")}>
              <Check className="h-6 w-6 shrink-0" />
              <p className="text-sm font-medium">Thanks{name.trim() ? `, ${name.trim().split(" ")[0]}` : ""}! You&apos;ll get our offers and updates on WhatsApp.</p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className={input} aria-label="Your name" />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  inputMode="numeric"
                  placeholder="10-digit mobile number"
                  className={input}
                  aria-label="Mobile number"
                />
              </div>
              <label className={cn("flex min-h-10 cursor-pointer items-start gap-2.5 text-xs", accent ? "text-black/70" : "text-white/60")}>
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#c8ff00]" />
                I agree to receive offers and updates from HM Cycle on WhatsApp. I can stop them anytime by replying STOP.
              </label>
              {error && <p className={cn("text-xs", accent ? "text-red-800" : "text-red-400")}>{error}</p>}
              <button
                type="submit"
                className={cn(
                  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-xs font-bold uppercase tracking-[0.18em] transition sm:w-auto",
                  accent ? "bg-black text-accent hover:bg-black/80" : "bg-accent text-black hover:bg-white",
                )}
              >
                <Send className="h-4 w-4" /> {section.buttonLabel || "Subscribe"}
              </button>
            </form>
          )}
        </div>
      </Reveal>
    </Shell>
  );
}

export function TextSection({ section }: SectionProps) {
  const accent = isAccent(section);
  const paragraphs = section.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (!section.title && !paragraphs.length) return null;
  return (
    <Shell section={section}>
      <div className={cn("grid items-center gap-8", section.image && "lg:grid-cols-2 lg:gap-14")}>
        <Reveal>
          {section.eyebrow && (
            <p className={cn("text-[11px] font-semibold uppercase tracking-[0.3em]", accent ? "text-black/60" : "text-accent")}>{section.eyebrow}</p>
          )}
          {section.title && (
            <h2 className={cn("mt-2 text-2xl font-semibold tracking-tight sm:text-4xl", accent ? "text-black" : "text-white")}>{section.title}</h2>
          )}
          {section.subtitle && <p className={cn("mt-3 text-base", accent ? "text-black/70" : "text-white/70")}>{section.subtitle}</p>}
          <div className="mt-4 space-y-3">
            {paragraphs.map((p, i) => (
              <p key={i} className={cn("text-sm leading-relaxed sm:text-base", accent ? "text-black/75" : "text-white/60")}>
                {p}
              </p>
            ))}
          </div>
          {section.buttonLabel && section.buttonHref && (
            <Link
              href={section.buttonHref}
              className={cn(
                "group mt-6 inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-xs font-bold uppercase tracking-[0.18em] transition",
                accent ? "bg-black text-accent" : "bg-accent text-black hover:bg-white",
              )}
            >
              {section.buttonLabel} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
          )}
        </Reveal>
        {section.image && (
          <Reveal delay={0.1} className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/10 bg-surface">
            <ProductImage src={section.image} alt={section.title} />
          </Reveal>
        )}
      </div>
    </Shell>
  );
}

export function CtaSection({ section, state }: SectionProps) {
  const accent = isAccent(section);
  const phone = state.settings.supportPhone;
  return (
    <section className="py-10 sm:py-14">
      <Container>
        <Reveal
          className={cn(
            "relative overflow-hidden rounded-3xl p-7 sm:p-12",
            accent ? "bg-accent text-black" : section.background === "surface" ? "border border-white/10 bg-surface" : "border border-white/10 bg-surface-elevated",
          )}
        >
          {accent && <Bike className="pointer-events-none absolute -bottom-10 -right-6 h-56 w-56 text-black/10 sm:h-72 sm:w-72" />}
          {section.image && !accent && (
            <div className="absolute inset-0 opacity-30">
              <ProductImage src={section.image} alt="" />
            </div>
          )}
          <div className="relative max-w-2xl">
            {section.eyebrow && (
              <p className={cn("text-[11px] font-semibold uppercase tracking-[0.3em]", accent ? "text-black/60" : "text-accent")}>{section.eyebrow}</p>
            )}
            <h2 className={cn("mt-2 text-2xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl", accent ? "text-black" : "text-white")}>
              {section.title}
            </h2>
            {(section.body || section.subtitle) && (
              <p className={cn("mt-3 text-sm sm:text-base", accent ? "text-black/70" : "text-white/60")}>{section.body || section.subtitle}</p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              {section.buttonLabel && section.buttonHref && (
                <Link
                  href={section.buttonHref}
                  className={cn(
                    "group inline-flex min-h-12 items-center gap-2 rounded-full px-7 text-xs font-bold uppercase tracking-[0.18em] transition",
                    accent ? "bg-black text-accent hover:bg-black/85" : "bg-accent text-black hover:bg-white",
                  )}
                >
                  {section.buttonLabel} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </Link>
              )}
              {phone && (
                <a
                  href={`tel:${phone.replace(/\s/g, "")}`}
                  className={cn(
                    "inline-flex min-h-12 items-center gap-2 rounded-full border px-7 text-xs font-bold uppercase tracking-[0.18em] transition",
                    accent ? "border-black/30 text-black hover:bg-black/10" : "border-white/25 text-white hover:border-accent hover:text-accent",
                  )}
                >
                  <Phone className="h-4 w-4" /> Call us
                </a>
              )}
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
