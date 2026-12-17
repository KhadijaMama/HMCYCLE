"use client";

import { useMemo } from "react";
import { shippingFor } from "@/commerce/ops";
import { useCatalog, type ShopProduct } from "@/commerce/catalog";
import { useCart } from "@/context/CartContext";
import type { CartItem } from "@/types";

export type CartLine = {
  item: CartItem;
  /** Live product, or null when it is no longer on sale. */
  product: ShopProduct | null;
  /** Live price (falls back to the price saved in the cart). */
  price: number;
  maxQty: number;
  problem: string;
};

/** Cart items joined with live catalog data: current price, stock and problems. */
export function useCartLines() {
  const cart = useCart();
  const { ready, catalog, state } = useCatalog();

  return useMemo(() => {
    const byId = new Map(catalog.products.map((p) => [p.id, p]));
    const lines: CartLine[] = cart.items.map((item) => {
      const product = byId.get(item.productId) ?? null;
      let problem = "";
      if (ready && !product) problem = "No longer available. Please remove it.";
      else if (product && !product.inStock) problem = "Out of stock. Please remove it.";
      else if (product && item.quantity > product.stock) problem = `Only ${product.stock} available. Please lower the quantity.`;
      return {
        item,
        product,
        price: product?.price ?? item.price,
        maxQty: product ? product.stock : item.quantity,
        problem,
      };
    });
    const subtotal = lines.reduce((sum, l) => sum + l.price * l.item.quantity, 0);
    const shipping = shippingFor(state, subtotal);
    const freeAbove = state.settings.freeShippingAbove;
    return {
      ...cart,
      ready,
      catalog,
      lines,
      subtotal,
      shipping,
      total: subtotal + shipping,
      freeAbove,
      /** Amount still needed for free delivery, 0 when reached. */
      freeGap: freeAbove > 0 ? Math.max(0, freeAbove - subtotal) : 0,
      hasProblems: lines.some((l) => l.problem),
    };
  }, [cart, ready, catalog, state]);
}
