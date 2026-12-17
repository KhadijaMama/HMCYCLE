"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import type { ShopProduct } from "@/commerce/catalog";
import { ProductCard, ProductCardSkeleton } from "@/components/products/ProductCard";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  href,
  linkLabel = "View all",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">{eyebrow}</p>}
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-1.5 max-w-xl text-sm text-white/55">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold uppercase tracking-wider text-accent hover:text-white">
          {linkLabel} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

/** Responsive grid of product cards, with placeholders while loading. */
export function ProductGrid({
  products,
  ready = true,
  skeletons = 8,
  className,
  empty,
}: {
  products: ShopProduct[];
  ready?: boolean;
  skeletons?: number;
  className?: string;
  empty?: ReactNode;
}) {
  if (ready && products.length === 0 && empty) return <>{empty}</>;
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4", className)}>
      {ready
        ? products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)
        : Array.from({ length: skeletons }, (_, i) => <ProductCardSkeleton key={i} />)}
    </div>
  );
}

/** Horizontal, swipeable row of products (grid on large screens). */
export function ProductRail({ products, ready = true }: { products: ShopProduct[]; ready?: boolean }) {
  return (
    <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:gap-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
      {ready
        ? products.map((p) => (
            <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-auto">
              <ProductCard product={p} />
            </div>
          ))
        : Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="w-[46%] shrink-0 sm:w-[31%] lg:w-auto">
              <ProductCardSkeleton />
            </div>
          ))}
    </div>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-5 lg:px-8", className)}>{children}</div>;
}
