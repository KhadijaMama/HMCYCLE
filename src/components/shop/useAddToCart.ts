"use client";

import { useCallback } from "react";
import type { ShopProduct } from "@/commerce/catalog";
import { useCart } from "@/context/CartContext";

/**
 * Add to cart without going over the stock available for online orders.
 * Returns an error message, or null when the item was added.
 */
export function useAddToCart() {
  const { items, addItem } = useCart();
  return useCallback(
    (product: ShopProduct, qty = 1): string | null => {
      if (!product.inStock) return "This product is out of stock";
      const inCart = items.find((i) => i.productId === product.id)?.quantity ?? 0;
      if (inCart + qty > product.stock) {
        return inCart >= product.stock
          ? `You already have all ${product.stock} available in your cart`
          : `Only ${product.stock - inCart} more available`;
      }
      addItem(
        {
          productId: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          comparePrice: product.mrp > product.price ? product.mrp : null,
          image: product.image,
        },
        qty,
      );
      return null;
    },
    [items, addItem],
  );
}
