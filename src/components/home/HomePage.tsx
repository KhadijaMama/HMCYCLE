"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useCatalog } from "@/commerce/catalog";
import type { FaqItem, HomeSectionType } from "@/commerce/types";
import { HomeKeyframes } from "@/components/home/motion";
import {
  AgeSection,
  BlogSection,
  BrandsSection,
  CategoriesSection,
  CtaSection,
  HeroSection,
  NewsletterSection,
  OffersSection,
  ProductsSection,
  PromoSection,
  ReviewsSection,
  StatsSection,
  StoresSection,
  TextSection,
  TrustSection,
  VideoSection,
  WhySection,
  type SectionProps,
} from "@/components/home/sections";
import { Container, ProductGrid } from "@/components/shop/Sections";

/** One component per section type the super admin can add in the Home Page Builder. */
const SECTIONS: Record<HomeSectionType, ComponentType<SectionProps>> = {
  hero: HeroSection,
  trust: TrustSection,
  categories: CategoriesSection,
  offers: OffersSection,
  products: ProductsSection,
  brands: BrandsSection,
  promo: PromoSection,
  age: AgeSection,
  stats: StatsSection,
  why: WhySection,
  stores: StoresSection,
  reviews: ReviewsSection,
  blog: BlogSection,
  video: VideoSection,
  newsletter: NewsletterSection,
  text: TextSection,
  cta: CtaSection,
};

export function HomePage() {
  const { ready, catalog, state } = useCatalog();

  if (!ready) return <HomeSkeleton />;

  const sections = state.content.homeSections.filter((s) => s.enabled);

  if (!sections.length) {
    return (
      <Container className="flex min-h-[50vh] flex-col items-center justify-center py-20 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">Welcome to HM Cycle</p>
        <h1 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">Bicycles, e-bikes and accessories</h1>
        <p className="mt-3 max-w-md text-sm text-white/55">Our home page is being updated. You can still browse every product.</p>
        <Link href="/products" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-accent px-7 text-xs font-bold uppercase tracking-[0.18em] text-black">
          Shop all products
        </Link>
      </Container>
    );
  }

  return (
    <div className="overflow-x-clip pb-6">
      <HomeKeyframes />
      {sections.map((section) => {
        const Section = SECTIONS[section.type];
        return Section ? <Section key={section.id} section={section} catalog={catalog} state={state} ready={ready} /> : null;
      })}
      <HomeFaqs faqs={state.content.seo.routes["/"]?.faqs ?? []} />
    </div>
  );
}

/** Common questions, visible on the page (also published as FAQ schema for Google and AI answers). */
function HomeFaqs({ faqs }: { faqs: FaqItem[] }) {
  const items = faqs.filter((f) => f.q.trim() && f.a.trim());
  if (!items.length) return null;
  return (
    <section className="py-12 sm:py-16">
      <Container className="max-w-3xl">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">Questions</p>
        <h2 className="mt-2 text-center text-2xl font-semibold tracking-tight text-white sm:text-3xl">Frequently asked questions</h2>
        <div className="mt-8 divide-y divide-white/10 rounded-2xl border border-white/10 bg-surface">
          {items.map((f, i) => (
            <details key={i} className="group px-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-medium text-white sm:text-base">
                {f.q}
                <Plus className="h-4 w-4 shrink-0 text-accent transition group-open:rotate-45" />
              </summary>
              <p className="pb-5 text-sm leading-relaxed text-white/60">{f.a}</p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}

/** Placeholder layout while the store loads, so the page does not jump. */
function HomeSkeleton() {
  return (
    <div className="pb-6">
      <div className="h-[460px] animate-pulse bg-white/5 sm:h-[540px] lg:h-[78vh] lg:max-h-[820px] lg:min-h-[560px]" />
      <div className="h-24 border-b border-white/10 bg-surface" />
      <Container className="space-y-6 py-12 sm:py-16">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-white/5" />
        <div className="-mx-5 flex gap-3 overflow-hidden px-5 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="aspect-[4/5] w-36 shrink-0 animate-pulse rounded-2xl bg-white/5 sm:w-auto" />
          ))}
        </div>
        <div className="h-8 w-48 animate-pulse rounded-lg bg-white/5" />
        <ProductGrid products={[]} ready={false} skeletons={4} />
      </Container>
    </div>
  );
}
