"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ShieldCheck, ShoppingBag } from "lucide-react";
import { sortProducts } from "@/commerce/catalog";
import { CartLineRow, FreeShippingBar } from "@/components/cart/CartParts";
import { useCartLines } from "@/components/cart/useCartLines";
import { Container, ProductRail, SectionHeading } from "@/components/shop/Sections";
import { formatPrice } from "@/lib/utils";

export default function CartPage() {
  const cart = useCartLines();
  const inCart = useMemo(() => new Set(cart.items.map((i) => i.productId)), [cart.items]);
  const suggestions = useMemo(
    () => sortProducts(cart.catalog.products.filter((p) => p.inStock && !inCart.has(p.id) && (p.featured || p.topRated)), "popular").slice(0, 4),
    [cart.catalog.products, inCart],
  );

  return (
    <Container className="pb-28 pt-6 sm:pt-8 lg:pb-16">
      <h1 className="text-2xl font-semibold text-white sm:text-3xl">
        Shopping cart {cart.itemCount > 0 && <span className="text-white/40">({cart.itemCount})</span>}
      </h1>

      {cart.items.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
          <ShoppingBag className="h-14 w-14 text-white/15" />
          <p className="mt-4 text-lg font-medium text-white">Your cart is empty</p>
          <p className="mt-1 text-sm text-white/50">Browse bikes and accessories and add what you like.</p>
          <Link href="/products" className="mt-6 rounded-full bg-accent px-8 py-3 text-xs font-bold uppercase tracking-wider text-black">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div>
            <FreeShippingBar subtotal={cart.subtotal} freeAbove={cart.freeAbove} gap={cart.freeGap} />
            <ul className="mt-2 divide-y divide-white/5">
              {cart.lines.map((line) => (
                <CartLineRow
                  key={line.item.productId}
                  large
                  line={line}
                  onQuantity={(q) => cart.updateQuantity(line.item.productId, Math.min(q, line.maxQty || q))}
                  onRemove={() => cart.removeItem(line.item.productId)}
                />
              ))}
            </ul>
            <button type="button" onClick={cart.clearCart} className="mt-2 text-xs text-white/45 hover:text-red-300">
              Clear cart
            </button>
          </div>

          <aside className="h-fit rounded-3xl border border-white/10 bg-surface p-6 lg:sticky lg:top-36">
            <h2 className="text-lg font-semibold text-white">Order summary</h2>
            <dl className="mt-4 space-y-2.5 text-sm text-white/60">
              <div className="flex justify-between">
                <dt>Subtotal ({cart.itemCount} items)</dt>
                <dd className="text-white">{formatPrice(cart.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Delivery</dt>
                <dd className={cart.shipping === 0 ? "text-accent" : "text-white"}>{cart.shipping === 0 ? "Free" : formatPrice(cart.shipping)}</dd>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3 text-base font-semibold text-white">
                <dt>Total</dt>
                <dd>{formatPrice(cart.total)}</dd>
              </div>
            </dl>
            <p className="mt-1 text-xs text-white/40">Inclusive of all taxes. Apply coupons at checkout.</p>
            {cart.hasProblems && (
              <p className="mt-4 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-200">Some items need attention. Update or remove them to continue.</p>
            )}
            {cart.hasProblems ? (
              <span className="mt-5 block w-full cursor-not-allowed rounded-full bg-white/10 py-3.5 text-center text-xs font-bold uppercase tracking-wider text-white/40">
                Proceed to checkout
              </span>
            ) : (
              <Link href="/checkout" className="mt-5 block w-full rounded-full bg-accent py-3.5 text-center text-xs font-bold uppercase tracking-wider text-black hover:bg-white">
                Proceed to checkout
              </Link>
            )}
            <Link href="/products" className="mt-3 block text-center text-xs text-white/55 hover:text-accent">
              Continue shopping
            </Link>
            <p className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-white/50">
              <ShieldCheck className="h-4 w-4 text-accent" /> Secure checkout · Cash on delivery available
            </p>
          </aside>
        </div>
      )}

      {cart.ready && suggestions.length > 0 && (
        <section className="mt-16">
          <SectionHeading title="You may also like" href="/products" />
          <ProductRail products={suggestions} />
        </section>
      )}
    </Container>
  );
}
