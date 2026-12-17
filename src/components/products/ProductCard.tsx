"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import type { ShopProduct } from "@/commerce/catalog";
import { ProductImage } from "@/components/shop/ProductImage";
import { useAddToCart } from "@/components/shop/useAddToCart";
import { useWishlist } from "@/context/wishlist";
import { cn, formatPrice } from "@/lib/utils";

export function ProductCard({ product, className, priority }: { product: ShopProduct; className?: string; priority?: boolean }) {
  const addToCart = useAddToCart();
  const { has, toggle } = useWishlist();
  const [message, setMessage] = useState("");
  const saved = has(product.id);

  const add = () => {
    const error = addToCart(product);
    setMessage(error ?? "");
    if (error) setTimeout(() => setMessage(""), 2500);
  };

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface-elevated transition hover:border-white/25",
        className,
      )}
    >
      <Link href={`/products/${product.slug}`} className="relative block aspect-square overflow-hidden bg-surface">
        <ProductImage
          src={product.image}
          alt={product.name}
          priority={priority}
          className={cn("transition duration-500 group-hover:scale-105", !product.inStock && "opacity-50")}
        />
        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {product.discount > 0 && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-black">{product.discount}% OFF</span>
          )}
          {product.isNew && (
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-black">NEW</span>
          )}
        </div>
        {!product.inStock && (
          <span className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-black/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
            Out of stock
          </span>
        )}
      </Link>

      <button
        type="button"
        onClick={() => toggle(product.id)}
        aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
        aria-pressed={saved}
        className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black"
      >
        <Heart className={cn("h-4 w-4", saved && "fill-accent text-accent")} />
      </button>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="truncate text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
          {product.brand?.name ?? product.category.name}
        </p>
        <Link href={`/products/${product.slug}`} className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug text-white hover:text-accent">
          {product.name}
        </Link>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-base font-semibold text-white sm:text-lg">{formatPrice(product.price)}</span>
          {product.discount > 0 && <span className="text-xs text-white/40 line-through">{formatPrice(product.mrp)}</span>}
        </div>
        <p className={cn("mt-1 text-[11px]", product.lowStock ? "text-amber-300" : "text-white/40")}>
          {!product.inStock ? "Currently unavailable" : product.lowStock ? `Only ${product.stock} left` : "In stock · Free delivery"}
        </p>

        <button
          type="button"
          onClick={add}
          disabled={!product.inStock}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-accent py-2 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-white disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          {product.inStock ? "Add to cart" : "Sold out"}
        </button>
        {message && <p className="mt-1.5 text-center text-[11px] text-amber-300">{message}</p>}
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-surface-elevated">
      <div className="aspect-square animate-pulse bg-white/5" />
      <div className="space-y-2 p-4">
        <div className="h-2.5 w-1/3 animate-pulse rounded bg-white/10" />
        <div className="h-3.5 w-full animate-pulse rounded bg-white/10" />
        <div className="h-3.5 w-2/3 animate-pulse rounded bg-white/10" />
        <div className="mt-3 h-8 w-full animate-pulse rounded-full bg-white/5" />
      </div>
    </div>
  );
}
