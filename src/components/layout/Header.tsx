"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, Heart, Menu, Phone, Search, ShoppingBag, Truck, User, X } from "lucide-react";
import { filterProducts, useCatalog } from "@/commerce/catalog";
import { ProductImage } from "@/components/shop/ProductImage";
import { useCustomer } from "@/components/account/useCustomer";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/wishlist";
import { cn, formatPrice } from "@/lib/utils";

const EXTRA_LINKS = [
  { href: "/track-order", label: "Track Order" },
  { href: "/service", label: "Service" },
  { href: "/test-ride", label: "Test Ride" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const pathname = usePathname();
  const { itemCount, openCart } = useCart();
  const { count: wishCount } = useWishlist();
  const { customer } = useCustomer();
  const { catalog, state } = useCatalog();
  // The drawer is open only on the page where it was opened, so it closes on navigation.
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null);
  const menuOpen = menuOpenOn === pathname;

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const settings = state.settings;
  const announcement = state.content.announcement;
  const navCategories = catalog.topCategories.filter((c) => c.productCount > 0);
  const navBrands = catalog.brands.filter((b) => b.productCount > 0);

  return (
    <>
      {announcement.enabled && announcement.text && (
      <div className="bg-accent text-black">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-4 px-5 py-1.5 text-[11px] font-semibold sm:justify-between lg:px-8">
          {announcement.link ? (
            <Link href={announcement.link} className="flex items-center gap-1.5 text-center hover:underline">
              <Truck className="h-3.5 w-3.5 shrink-0" />
              {announcement.text}
            </Link>
          ) : (
            <p className="flex items-center gap-1.5 text-center">
              <Truck className="h-3.5 w-3.5 shrink-0" />
              {announcement.text}
            </p>
          )}
          {settings.supportPhone && (
            <a href={`tel:${settings.supportPhone.replace(/\s/g, "")}`} className="hidden items-center gap-1.5 sm:flex">
              <Phone className="h-3.5 w-3.5" /> {settings.supportPhone}
            </a>
          )}
        </div>
      </div>
      )}

      <header className="sticky top-0 z-50 border-b border-white/10 bg-black/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 lg:gap-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMenuOpenOn(pathname)}
            className="-ml-1 rounded-full p-2 text-white hover:bg-white/10 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/" className="shrink-0 text-base font-bold tracking-[0.25em] text-white">
            HM<span className="text-accent"> CYCLE</span>
          </Link>

          <div className="hidden flex-1 md:block">
            <SearchBox />
          </div>

          <div className="ml-auto flex items-center gap-0.5 md:ml-0">
            <Link href="/account" className="flex items-center gap-2 rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white" aria-label="Account">
              <User className="h-5 w-5" />
              <span className="hidden text-xs font-medium xl:inline">{customer ? customer.name.split(" ")[0] : "Sign in"}</span>
            </Link>
            <Link href="/wishlist" className="relative hidden rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white sm:block" aria-label="Wishlist">
              <Heart className="h-5 w-5" />
              {wishCount > 0 && <Count n={wishCount} />}
            </Link>
            <button type="button" onClick={openCart} className="relative rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white" aria-label="Cart">
              <ShoppingBag className="h-5 w-5" />
              {itemCount > 0 && <Count n={itemCount} />}
            </button>
          </div>
        </div>

        <div className="px-4 pb-3 md:hidden">
          <SearchBox />
        </div>

        <nav className="hidden border-t border-white/5 lg:block">
          <ul className="mx-auto flex max-w-7xl items-center gap-1 px-8">
            <li>
              <NavLink href="/products" active={pathname === "/products"}>All Products</NavLink>
            </li>
            {navCategories.map((cat) => (
              <li key={cat.id} className="group relative">
                <NavLink href={`/categories/${cat.slug}`} active={pathname === `/categories/${cat.slug}`}>
                  {cat.name}
                  {cat.children.length > 0 && <ChevronDown className="h-3 w-3" />}
                </NavLink>
                {cat.children.length > 0 && (
                  <div className="invisible absolute left-0 top-full z-10 min-w-52 translate-y-1 rounded-2xl border border-white/10 bg-surface-elevated p-2 opacity-0 shadow-2xl transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                    {cat.children.map((child) => (
                      <Link key={child.id} href={`/categories/${child.slug}`} className="block rounded-xl px-3 py-2 text-sm text-white/75 hover:bg-white/5 hover:text-white">
                        {child.name}
                      </Link>
                    ))}
                  </div>
                )}
              </li>
            ))}
            <li className="group relative">
              <NavLink href="/brands" active={pathname.startsWith("/brands")}>
                Brands <ChevronDown className="h-3 w-3" />
              </NavLink>
              <div className="invisible absolute left-0 top-full z-10 grid w-80 translate-y-1 grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-surface-elevated p-2 opacity-0 shadow-2xl transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                {navBrands.map((b) => (
                  <Link key={b.id} href={`/brands/${b.slug}`} className="rounded-xl px-3 py-2 text-sm text-white/75 hover:bg-white/5 hover:text-white">
                    {b.name}
                  </Link>
                ))}
              </div>
            </li>
            <li className="ml-auto flex">
              {EXTRA_LINKS.slice(0, 3).map((l) => (
                <NavLink key={l.href} href={l.href} active={pathname === l.href}>{l.label}</NavLink>
              ))}
            </li>
          </ul>
        </nav>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setMenuOpenOn(null)} />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <span className="text-sm font-bold tracking-[0.25em] text-white">HM<span className="text-accent"> CYCLE</span></span>
              <button type="button" onClick={() => setMenuOpenOn(null)} className="rounded-full p-2 text-white/70 hover:bg-white/10" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <Link href="/account" className="mb-3 flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 text-sm text-white">
                <User className="h-5 w-5 text-accent" />
                {customer ? `Hi, ${customer.name.split(" ")[0]} · My account` : "Sign in / Register"}
              </Link>
              <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/40">Shop</p>
              <DrawerLink href="/products">All Products</DrawerLink>
              {navCategories.map((cat) => (
                <div key={cat.id}>
                  <DrawerLink href={`/categories/${cat.slug}`} count={cat.productCount}>{cat.name}</DrawerLink>
                  {cat.children.map((child) => (
                    <Link key={child.id} href={`/categories/${child.slug}`} className="block py-2 pl-8 pr-3 text-sm text-white/55 hover:text-white">
                      {child.name}
                    </Link>
                  ))}
                </div>
              ))}
              <p className="px-3 pb-1 pt-5 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/40">Brands</p>
              <div className="flex flex-wrap gap-2 px-3 pt-1">
                {navBrands.map((b) => (
                  <Link key={b.id} href={`/brands/${b.slug}`} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80">
                    {b.name}
                  </Link>
                ))}
              </div>
              <p className="px-3 pb-1 pt-5 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/40">Help</p>
              <DrawerLink href="/wishlist">Wishlist</DrawerLink>
              {EXTRA_LINKS.map((l) => (
                <DrawerLink key={l.href} href={l.href}>{l.label}</DrawerLink>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Count({ n }: { n: number }) {
  return (
    <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-black">
      {n > 99 ? "99+" : n}
    </span>
  );
}

function NavLink({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-1 whitespace-nowrap px-3 py-3 text-[13px] font-medium transition",
        active ? "text-accent" : "text-white/75 hover:text-white",
      )}
    >
      {children}
    </Link>
  );
}

function DrawerLink({ href, children, count }: { href: string; children: React.ReactNode; count?: number }) {
  return (
    <Link href={href} className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px] font-medium text-white hover:bg-white/5">
      <span>{children}</span>
      <span className="flex items-center gap-2 text-xs text-white/40">
        {count !== undefined && count}
        <ChevronRight className="h-4 w-4" />
      </span>
    </Link>
  );
}

/** Search with live product suggestions from the catalog. */
function SearchBox() {
  const router = useRouter();
  const { catalog, ready } = useCatalog();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const results = useMemo(
    () => (query.trim().length >= 2 ? filterProducts(catalog.products, { search: query }).slice(0, 6) : []),
    [catalog.products, query],
  );

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setOpen(false);
    router.push(query.trim() ? `/products?search=${encodeURIComponent(query.trim())}` : "/products");
  };

  return (
    <div ref={box} className="relative w-full max-w-xl">
      <form onSubmit={submit} className="flex items-center rounded-full border border-white/15 bg-white/5 focus-within:border-accent">
        <Search className="ml-4 h-4 w-4 shrink-0 text-white/40" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search bikes, brands, accessories"
          className="w-full bg-transparent px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/40"
          aria-label="Search products"
        />
      </form>
      {open && ready && query.trim().length >= 2 && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-surface-elevated shadow-2xl">
          {results.length === 0 ? (
            <p className="px-4 py-4 text-sm text-white/50">No products match “{query}”.</p>
          ) : (
            <>
              {results.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 hover:bg-white/5"
                >
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-surface">
                    <ProductImage src={p.image} alt="" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-white">{p.name}</p>
                    <p className="text-xs text-white/45">{p.brand?.name ?? p.category.name}</p>
                  </div>
                  <span className="text-sm font-semibold text-white">{formatPrice(p.price)}</span>
                </Link>
              ))}
              <button type="button" onClick={submit} className="w-full border-t border-white/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-accent hover:bg-white/5">
                See all results for “{query}”
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
