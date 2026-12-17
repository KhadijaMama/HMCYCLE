"use client";

import Link from "next/link";
import { Minus, Plus, Trash2, Truck } from "lucide-react";
import { ProductImage } from "@/components/shop/ProductImage";
import type { CartLine } from "@/components/cart/useCartLines";
import { cn, formatPrice } from "@/lib/utils";

/** One cart line: image, name, price, quantity stepper capped at stock. */
export function CartLineRow({
  line,
  onQuantity,
  onRemove,
  onNavigate,
  large = false,
}: {
  line: CartLine;
  onQuantity: (qty: number) => void;
  onRemove: () => void;
  onNavigate?: () => void;
  large?: boolean;
}) {
  const { item, product, price, maxQty, problem } = line;
  const href = product ? `/products/${product.slug}` : null;
  const name = product?.name ?? item.name;
  const image = product?.image ?? item.image;

  return (
    <li className={cn("flex gap-3 py-4", large && "sm:gap-5")}>
      <div className={cn("shrink-0 overflow-hidden rounded-xl bg-surface", large ? "h-24 w-24 sm:h-28 sm:w-28" : "h-20 w-20")}>
        <ProductImage src={image} alt={name} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          {href ? (
            <Link href={href} onClick={onNavigate} className="line-clamp-2 text-sm font-medium text-white hover:text-accent">
              {name}
            </Link>
          ) : (
            <p className="line-clamp-2 text-sm font-medium text-white/60">{name}</p>
          )}
          <button type="button" onClick={onRemove} aria-label={`Remove ${name}`} className="shrink-0 rounded-full p-1.5 text-white/40 hover:bg-white/10 hover:text-red-300">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-0.5 text-xs text-white/45">
          {formatPrice(price)} each
          {product?.brand && ` · ${product.brand.name}`}
        </p>
        {problem && <p className="mt-1 text-xs text-amber-300">{problem}</p>}
        <div className="mt-auto flex items-center justify-between pt-2">
          <div className="flex items-center rounded-full border border-white/15">
            <button
              type="button"
              onClick={() => onQuantity(item.quantity - 1)}
              aria-label="Decrease quantity"
              className="flex h-8 w-8 items-center justify-center text-white"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-7 text-center text-sm font-semibold text-white" aria-live="polite">{item.quantity}</span>
            <button
              type="button"
              onClick={() => onQuantity(item.quantity + 1)}
              disabled={!product || item.quantity >= maxQty}
              aria-label="Increase quantity"
              className="flex h-8 w-8 items-center justify-center text-white disabled:opacity-30"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-sm font-semibold text-white">{formatPrice(price * item.quantity)}</p>
        </div>
      </div>
    </li>
  );
}

export function FreeShippingBar({ subtotal, freeAbove, gap }: { subtotal: number; freeAbove: number; gap: number }) {
  if (freeAbove <= 0) return null;
  const pct = Math.min(100, Math.round((subtotal / freeAbove) * 100));
  return (
    <div className="rounded-2xl border border-white/10 bg-surface-elevated p-3">
      <p className="flex items-center gap-2 text-xs text-white/75">
        <Truck className="h-4 w-4 text-accent" />
        {gap > 0 ? (
          <span>
            Add <strong className="text-white">{formatPrice(gap)}</strong> more for free delivery
          </span>
        ) : (
          <span className="font-medium text-accent">You get free delivery</span>
        )}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
