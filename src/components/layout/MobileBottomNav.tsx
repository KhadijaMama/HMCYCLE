"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, LayoutGrid, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/wishlist";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/products", label: "Shop", icon: LayoutGrid },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account", label: "Account", icon: User },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { itemCount, openCart } = useCart();
  const { count } = useWishlist();

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const badge = (n: number) =>
    n > 0 && (
      <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-black">
        {n}
      </span>
    );

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-black/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {LINKS.slice(0, 2).map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className={cn("flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium", isActive(href) ? "text-accent" : "text-white/55")}>
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          </li>
        ))}
        <li>
          <button type="button" onClick={openCart} className="flex w-full flex-col items-center gap-1 py-2.5 text-[10px] font-medium text-white/55">
            <span className="relative">
              <ShoppingBag className="h-5 w-5" />
              {badge(itemCount)}
            </span>
            Cart
          </button>
        </li>
        {LINKS.slice(2).map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className={cn("flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium", isActive(href) ? "text-accent" : "text-white/55")}>
              <span className="relative">
                <Icon className="h-5 w-5" />
                {href === "/wishlist" && badge(count)}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
