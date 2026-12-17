"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ShoppingBag, X } from "lucide-react";
import { CartLineRow, FreeShippingBar } from "@/components/cart/CartParts";
import { useCartLines } from "@/components/cart/useCartLines";
import { formatPrice } from "@/lib/utils";

export function CartDrawer() {
  const cart = useCartLines();
  const { isOpen, closeCart } = cart;

  // Escape closes the drawer and the page behind it does not scroll.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[90]">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={closeCart} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your cart"
        className="absolute inset-y-0 right-0 flex w-full flex-col border-l border-white/10 bg-surface shadow-2xl sm:max-w-md"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-base font-semibold text-white">
            Your cart {cart.itemCount > 0 && <span className="text-white/45">({cart.itemCount})</span>}
          </h2>
          <button type="button" onClick={closeCart} aria-label="Close cart" className="rounded-full p-2 text-white/70 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        {cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <ShoppingBag className="h-14 w-14 text-white/15" />
            <p className="mt-4 font-medium text-white">Your cart is empty</p>
            <p className="mt-1 text-sm text-white/50">Find your next ride.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {cart.catalog.topCategories
                .filter((c) => c.productCount > 0)
                .map((c) => (
                  <Link key={c.id} href={`/categories/${c.slug}`} onClick={closeCart} className="rounded-full border border-white/15 px-4 py-2 text-xs text-white/80 hover:border-accent hover:text-accent">
                    {c.name}
                  </Link>
                ))}
            </div>
            <Link href="/products" onClick={closeCart} className="mt-6 rounded-full bg-accent px-7 py-3 text-xs font-bold uppercase tracking-wider text-black">
              Shop all products
            </Link>
          </div>
        ) : (
          <>
            <div className="px-5 pt-4">
              <FreeShippingBar subtotal={cart.subtotal} freeAbove={cart.freeAbove} gap={cart.freeGap} />
            </div>
            <ul className="flex-1 divide-y divide-white/5 overflow-y-auto px-5">
              {cart.lines.map((line) => (
                <CartLineRow
                  key={line.item.productId}
                  line={line}
                  onQuantity={(q) => cart.updateQuantity(line.item.productId, Math.min(q, line.maxQty || q))}
                  onRemove={() => cart.removeItem(line.item.productId)}
                  onNavigate={closeCart}
                />
              ))}
            </ul>
            <div className="border-t border-white/10 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
              <div className="flex justify-between text-sm text-white/60">
                <span>Subtotal</span>
                <span className="text-base font-semibold text-white">{formatPrice(cart.subtotal)}</span>
              </div>
              <p className="mt-1 text-xs text-white/40">
                {cart.shipping === 0 ? "Free delivery" : `Delivery ${formatPrice(cart.shipping)}`} · Taxes included · Coupons at checkout
              </p>
              {cart.hasProblems && <p className="mt-2 text-xs text-amber-300">Fix the items marked above to check out.</p>}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Link href="/cart" onClick={closeCart} className="rounded-full border border-white/20 py-3 text-center text-xs font-bold uppercase tracking-wider text-white hover:border-accent hover:text-accent">
                  View cart
                </Link>
                <Link
                  href={cart.hasProblems ? "/cart" : "/checkout"}
                  onClick={closeCart}
                  className="rounded-full bg-accent py-3 text-center text-xs font-bold uppercase tracking-wider text-black hover:bg-white"
                >
                  Checkout
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
