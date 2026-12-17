"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useCatalog, type ShopProduct } from "@/commerce/catalog";
import { Container, ProductGrid } from "@/components/shop/Sections";
import { useAddToCart } from "@/components/shop/useAddToCart";
import { useWishlist } from "@/context/wishlist";

export default function WishlistPage() {
  const { ready, catalog } = useCatalog();
  const { ids, toggle } = useWishlist();
  const addToCart = useAddToCart();
  const [message, setMessage] = useState("");

  const products = useMemo(() => {
    const byId = new Map(catalog.products.map((p) => [p.id, p]));
    return ids.map((id) => byId.get(id)).filter((p): p is ShopProduct => !!p);
  }, [ids, catalog.products]);

  const moveAll = () => {
    let moved = 0;
    const skipped: string[] = [];
    for (const p of products) {
      if (addToCart(p) === null) {
        moved += 1;
        toggle(p.id);
      } else skipped.push(p.name);
    }
    setMessage(
      moved === 0
        ? "Nothing could be added: these items are out of stock or already in your cart at the maximum."
        : `${moved} item${moved === 1 ? "" : "s"} moved to your cart.${skipped.length ? ` ${skipped.length} could not be added (out of stock or limit reached).` : ""}`,
    );
  };

  const clear = () => {
    ids.forEach((id) => toggle(id));
    setMessage("");
  };

  return (
    <Container className="pb-28 pt-6 sm:pt-8 lg:pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white sm:text-3xl">My wishlist</h1>
          {ready && <p className="mt-1 text-sm text-white/50">{products.length} saved item{products.length === 1 ? "" : "s"}</p>}
        </div>
        {products.length > 0 && (
          <div className="flex gap-2">
            <button type="button" onClick={clear} className="rounded-full border border-white/15 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white/70 hover:text-white">
              Clear
            </button>
            <button type="button" onClick={moveAll} className="rounded-full bg-accent px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black hover:bg-white">
              Move all to cart
            </button>
          </div>
        )}
      </div>
      {message && <p className="mt-4 rounded-xl bg-white/5 p-3 text-sm text-white/75">{message}</p>}

      <div className="mt-6">
        <ProductGrid
          products={products}
          ready={ready}
          skeletons={4}
          empty={
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
              <Heart className="h-12 w-12 text-white/15" />
              <p className="mt-4 text-lg font-medium text-white">No saved items yet</p>
              <p className="mt-1 text-sm text-white/50">Tap the heart on any product to save it here.</p>
              <Link href="/products" className="mt-6 rounded-full bg-accent px-8 py-3 text-xs font-bold uppercase tracking-wider text-black">
                Browse products
              </Link>
            </div>
          }
        />
      </div>
    </Container>
  );
}
