"use client";

import { Suspense, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import {
  SHOP_SORTS,
  filterProducts,
  sortProducts,
  useCatalog,
  type ShopBrand,
  type ShopCategory,
  type ShopFilters,
  type ShopProduct,
  type ShopSort,
} from "@/commerce/catalog";
import { ProductImage } from "@/components/shop/ProductImage";
import { Container, ProductGrid } from "@/components/shop/Sections";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { cn, formatPrice } from "@/lib/utils";

type FacetKey = "category" | "brand";

export type ShopListingProps = {
  title: string;
  description?: string;
  banner?: { image: string; eyebrow?: string };
  /** Fixed filters for this page (e.g. the category or brand). */
  baseFilters?: ShopFilters;
  hideFilters?: FacetKey[];
  breadcrumbs: { label: string; href?: string }[];
  /** Extra content under the heading, e.g. sub-category chips. */
  children?: ReactNode;
};

const PAGE_SIZE = 24;

const PRICE_PRESETS: { label: string; min?: number; max?: number }[] = [
  { label: "Under ₹5,000", max: 4999 },
  { label: "₹5,000 – ₹10,000", min: 5000, max: 10000 },
  { label: "₹10,000 – ₹20,000", min: 10000, max: 20000 },
  { label: "₹20,000 – ₹40,000", min: 20000, max: 40000 },
  { label: "Above ₹40,000", min: 40000 },
];

const AGE_OPTIONS = [
  { label: "2–4 years", age: 3 },
  { label: "5–7 years", age: 6 },
  { label: "8–11 years", age: 10 },
  { label: "12–15 years", age: 13 },
  { label: "16+ / adults", age: 25 },
];

export function ShopListing(props: ShopListingProps) {
  return (
    <Suspense fallback={<ListingFallback title={props.title} />}>
      <ListingInner {...props} />
    </Suspense>
  );
}

function ListingFallback({ title }: { title: string }) {
  return (
    <Container className="pb-16 pt-6 sm:pt-8">
      <h1 className="text-3xl font-semibold text-white">{title}</h1>
      <ProductGrid products={[]} ready={false} className="mt-8" />
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* URL state                                                           */
/* ------------------------------------------------------------------ */

type UserFilters = {
  search: string;
  categories: string[];
  brands: string[];
  min?: number;
  max?: number;
  inStock: boolean;
  age?: number;
  sort: ShopSort;
};

function list(value: string | null) {
  return value ? value.split(",").map((s) => s.trim()).filter(Boolean) : [];
}

function num(value: string | null) {
  if (value === null || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function readParams(params: URLSearchParams): UserFilters {
  const sort = params.get("sort");
  return {
    search: params.get("search") ?? "",
    categories: list(params.get("category")),
    brands: list(params.get("brand")),
    min: num(params.get("min")),
    max: num(params.get("max")),
    inStock: params.get("stock") === "1",
    age: num(params.get("age")),
    sort: SHOP_SORTS.some((s) => s.value === sort) ? (sort as ShopSort) : "featured",
  };
}

function writeParams(f: UserFilters) {
  const p = new URLSearchParams();
  if (f.search) p.set("search", f.search);
  if (f.categories.length) p.set("category", f.categories.join(","));
  if (f.brands.length) p.set("brand", f.brands.join(","));
  if (f.min !== undefined) p.set("min", String(f.min));
  if (f.max !== undefined) p.set("max", String(f.max));
  if (f.inStock) p.set("stock", "1");
  if (f.age !== undefined) p.set("age", String(f.age));
  if (f.sort !== "featured") p.set("sort", f.sort);
  return p.toString();
}

/* ------------------------------------------------------------------ */
/* Listing                                                             */
/* ------------------------------------------------------------------ */

function ListingInner({ title, description, banner, baseFilters = {}, hideFilters = [], breadcrumbs, children }: ShopListingProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { ready, catalog } = useCatalog();
  const [sheetOpen, setSheetOpen] = useState(false);
  const qs = params.toString();
  const user = useMemo(() => readParams(new URLSearchParams(qs)), [qs]);
  const [more, setMore] = useState({ key: "", count: PAGE_SIZE });
  const visible = more.key === qs ? more.count : PAGE_SIZE;

  const update = (patch: Partial<UserFilters>) => {
    const next = writeParams({ ...user, ...patch });
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
  };

  const baseKey = JSON.stringify(baseFilters);
  const base = useMemo(
    () => filterProducts(catalog.products, JSON.parse(baseKey) as ShopFilters),
    [catalog.products, baseKey],
  );

  const results = useMemo(() => {
    const filtered = filterProducts(base, {
      search: user.search || undefined,
      categories: user.categories.length ? user.categories : undefined,
      brands: user.brands.length ? user.brands : undefined,
      minPrice: user.min,
      maxPrice: user.max,
      inStockOnly: user.inStock,
      age: user.age,
    });
    return sortProducts(filtered, user.sort);
  }, [base, user]);

  const facets = useFacets(base, catalog.categories, catalog.brands);
  const showCategory = !hideFilters.includes("category") && facets.categories.length > 1;
  const showBrand = !hideFilters.includes("brand") && facets.brands.length > 1;

  const chips: { label: string; clear: () => void }[] = [];
  if (user.search) chips.push({ label: `“${user.search}”`, clear: () => update({ search: "" }) });
  for (const slug of user.categories)
    chips.push({ label: facets.categoryName(slug), clear: () => update({ categories: user.categories.filter((c) => c !== slug) }) });
  for (const slug of user.brands)
    chips.push({ label: facets.brandName(slug), clear: () => update({ brands: user.brands.filter((b) => b !== slug) }) });
  if (user.min !== undefined || user.max !== undefined)
    chips.push({ label: priceLabel(user.min, user.max), clear: () => update({ min: undefined, max: undefined }) });
  if (user.inStock) chips.push({ label: "In stock", clear: () => update({ inStock: false }) });
  if (user.age !== undefined)
    chips.push({ label: AGE_OPTIONS.find((a) => a.age === user.age)?.label ?? `Age ${user.age}`, clear: () => update({ age: undefined }) });
  const filterCount = chips.filter((c) => !c.label.startsWith("“")).length;
  const clearAll = () => update({ search: "", categories: [], brands: [], min: undefined, max: undefined, inStock: false, age: undefined });

  const panel = (
    <FilterPanel
      user={user}
      update={update}
      facets={facets}
      showCategory={showCategory}
      showBrand={showBrand}
    />
  );

  const shown = results.slice(0, visible);

  return (
    <div className="pb-16">
      {banner ? (
        <section className="relative overflow-hidden border-b border-white/10">
          <div className="absolute inset-0">
            <ProductImage src={banner.image} alt="" priority className="opacity-45" />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/75 to-black/30" />
          </div>
          <Container className="relative pb-10 pt-6 sm:pb-14 sm:pt-8">
            <Breadcrumbs items={breadcrumbs} />
            {banner.eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">{banner.eyebrow}</p>}
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-5xl">{title}</h1>
            {description && <p className="mt-3 max-w-2xl text-sm text-white/65 sm:text-base">{description}</p>}
          </Container>
        </section>
      ) : (
        <Container className="pt-6 sm:pt-8">
          <Breadcrumbs items={breadcrumbs} />
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-sm text-white/55 sm:text-base">{description}</p>}
        </Container>
      )}

      {children && <Container className="pt-6">{children}</Container>}

      {/* Mobile toolbar */}
      <div className="sticky top-[118px] z-30 mt-5 border-y border-white/10 bg-black/90 backdrop-blur md:top-[66px] lg:hidden">
        <Container className="flex items-center gap-2 py-2.5">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-sm font-medium text-white"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters{filterCount > 0 && ` (${filterCount})`}
          </button>
          <SortSelect value={user.sort} onChange={(sort) => update({ sort })} className="ml-auto" />
        </Container>
      </div>

      <Container className="mt-6 lg:mt-8">
        <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-8">
          <aside className="hidden lg:block">
            <div className="sticky top-[150px] max-h-[calc(100vh-170px)] overflow-y-auto pr-2">{panel}</div>
          </aside>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto text-sm text-white/55">
                {ready ? `${results.length} product${results.length === 1 ? "" : "s"}` : "Loading products…"}
              </p>
              <SortSelect value={user.sort} onChange={(sort) => update({ sort })} className="hidden lg:block" />
            </div>

            {chips.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {chips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={chip.clear}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs text-white hover:bg-white/15"
                  >
                    {chip.label} <X className="h-3.5 w-3.5" />
                  </button>
                ))}
                <button type="button" onClick={clearAll} className="h-8 px-2 text-xs font-semibold text-accent hover:underline">
                  Clear all
                </button>
              </div>
            )}

            <ProductGrid
              products={shown}
              ready={ready}
              className="mt-5 lg:grid-cols-3 xl:grid-cols-4"
              empty={
                <div className="mt-6 rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
                  <p className="text-lg font-medium text-white">No products match these filters</p>
                  <p className="mt-1 text-sm text-white/50">Try removing a filter or searching for something else.</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    {chips.length > 0 && (
                      <button type="button" onClick={clearAll} className="h-10 rounded-full bg-accent px-5 text-xs font-bold uppercase tracking-wider text-black">
                        Clear filters
                      </button>
                    )}
                    <Link href="/products" className="flex h-10 items-center rounded-full border border-white/20 px-5 text-xs font-bold uppercase tracking-wider text-white">
                      Browse all products
                    </Link>
                  </div>
                </div>
              }
            />

            {ready && results.length > visible && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => setMore({ key: qs, count: visible + PAGE_SIZE })}
                  className="h-11 rounded-full border border-white/20 px-8 text-xs font-bold uppercase tracking-wider text-white hover:border-accent hover:text-accent"
                >
                  Load more ({results.length - visible} left)
                </button>
              </div>
            )}
          </div>
        </div>
      </Container>

      {sheetOpen && (
        <div className="fixed inset-0 z-[90] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-black/70" onClick={() => setSheetOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-3xl border-t border-white/10 bg-surface">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <p className="font-semibold text-white">Filters</p>
              <button type="button" onClick={() => setSheetOpen(false)} className="rounded-full p-2 text-white/70 hover:bg-white/10" aria-label="Close filters">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{panel}</div>
            <div className="flex gap-3 border-t border-white/10 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button type="button" onClick={clearAll} className="h-11 flex-1 rounded-full border border-white/20 text-sm font-semibold text-white">
                Clear
              </button>
              <button type="button" onClick={() => setSheetOpen(false)} className="h-11 flex-[2] rounded-full bg-accent text-sm font-bold text-black">
                Show {results.length} product{results.length === 1 ? "" : "s"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function priceLabel(min?: number, max?: number) {
  if (min !== undefined && max !== undefined) return `${formatPrice(min)} – ${formatPrice(max)}`;
  if (min !== undefined) return `Above ${formatPrice(min)}`;
  return `Under ${formatPrice(max ?? 0)}`;
}

function SortSelect({ value, onChange, className }: { value: ShopSort; onChange: (v: ShopSort) => void; className?: string }) {
  return (
    <label className={cn("relative", className)}>
      <span className="sr-only">Sort by</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as ShopSort)}
        className="h-10 rounded-full border border-white/15 bg-black px-4 pr-8 text-sm text-white outline-none focus:border-accent"
      >
        {SHOP_SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Facets                                                              */
/* ------------------------------------------------------------------ */

type CategoryFacet = { slug: string; name: string; count: number; children: { slug: string; name: string; count: number }[] };
type BrandFacet = { slug: string; name: string; count: number };

function useFacets(
  base: ShopProduct[],
  categories: ShopCategory[],
  brands: ShopBrand[],
) {
  return useMemo(() => {
    const catCount = new Map<string, number>();
    const brandCount = new Map<string, number>();
    for (const p of base) {
      catCount.set(p.category.slug, (catCount.get(p.category.slug) ?? 0) + 1);
      if (p.rootCategory.slug !== p.category.slug)
        catCount.set(p.rootCategory.slug, (catCount.get(p.rootCategory.slug) ?? 0) + 1);
      if (p.brand) brandCount.set(p.brand.slug, (brandCount.get(p.brand.slug) ?? 0) + 1);
    }
    const categoryFacets: CategoryFacet[] = categories
      .filter((c) => !c.parentId && (catCount.get(c.slug) ?? 0) > 0)
      .map((c) => ({
        slug: c.slug,
        name: c.name,
        count: catCount.get(c.slug) ?? 0,
        children: c.children
          .filter((ch) => (catCount.get(ch.slug) ?? 0) > 0)
          .map((ch) => ({ slug: ch.slug, name: ch.name, count: catCount.get(ch.slug) ?? 0 })),
      }));
    const brandFacets: BrandFacet[] = brands
      .filter((b) => (brandCount.get(b.slug) ?? 0) > 0)
      .map((b) => ({ slug: b.slug, name: b.name, count: brandCount.get(b.slug) ?? 0 }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const allCats = categories.flatMap((c) => [c, ...c.children]);
    return {
      categories: categoryFacets,
      brands: brandFacets,
      categoryName: (slug: string) => allCats.find((c) => c.slug === slug)?.name ?? slug,
      brandName: (slug: string) => brands.find((b) => b.slug === slug)?.name ?? slug,
    };
  }, [base, categories, brands]);
}

function FilterPanel({
  user,
  update,
  facets,
  showCategory,
  showBrand,
}: {
  user: UserFilters;
  update: (patch: Partial<UserFilters>) => void;
  facets: ReturnType<typeof useFacets>;
  showCategory: boolean;
  showBrand: boolean;
}) {
  const toggle = (list: string[], slug: string) => (list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug]);

  return (
    <div className="space-y-6">
      {showCategory && (
        <FilterGroup title="Category">
          {facets.categories.map((c) => (
            <div key={c.slug}>
              <CheckRow
                label={c.name}
                count={c.count}
                checked={user.categories.includes(c.slug)}
                onChange={() => update({ categories: toggle(user.categories, c.slug) })}
              />
              {c.children.map((ch) => (
                <CheckRow
                  key={ch.slug}
                  label={ch.name}
                  count={ch.count}
                  indent
                  checked={user.categories.includes(ch.slug)}
                  onChange={() => update({ categories: toggle(user.categories, ch.slug) })}
                />
              ))}
            </div>
          ))}
        </FilterGroup>
      )}

      {showBrand && (
        <FilterGroup title="Brand">
          {facets.brands.map((b) => (
            <CheckRow
              key={b.slug}
              label={b.name}
              count={b.count}
              checked={user.brands.includes(b.slug)}
              onChange={() => update({ brands: toggle(user.brands, b.slug) })}
            />
          ))}
        </FilterGroup>
      )}

      <FilterGroup title="Price">
        {PRICE_PRESETS.map((preset) => {
          const active = user.min === preset.min && user.max === preset.max;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => update(active ? { min: undefined, max: undefined } : { min: preset.min, max: preset.max })}
              className={cn(
                "flex min-h-10 w-full items-center rounded-lg px-2 text-left text-sm",
                active ? "bg-accent-dim font-medium text-accent" : "text-white/75 hover:bg-white/5",
              )}
            >
              {preset.label}
            </button>
          );
        })}
        <PriceInputs key={`${user.min}-${user.max}`} min={user.min} max={user.max} onApply={(min, max) => update({ min, max })} />
      </FilterGroup>

      <FilterGroup title="Rider age">
        <select
          value={user.age ?? ""}
          onChange={(e) => update({ age: e.target.value === "" ? undefined : Number(e.target.value) })}
          className="h-10 w-full rounded-lg border border-white/15 bg-black px-3 text-sm text-white outline-none focus:border-accent"
        >
          <option value="">Any age</option>
          {AGE_OPTIONS.map((a) => (
            <option key={a.age} value={a.age}>
              {a.label}
            </option>
          ))}
        </select>
      </FilterGroup>

      <FilterGroup title="Availability">
        <CheckRow label="In stock only" checked={user.inStock} onChange={() => update({ inStock: !user.inStock })} />
      </FilterGroup>
    </div>
  );
}

function PriceInputs({ min, max, onApply }: { min?: number; max?: number; onApply: (min?: number, max?: number) => void }) {
  const [lo, setLo] = useState(min !== undefined ? String(min) : "");
  const [hi, setHi] = useState(max !== undefined ? String(max) : "");
  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const a = lo === "" ? undefined : Math.max(0, Number(lo));
    const b = hi === "" ? undefined : Math.max(0, Number(hi));
    if (a !== undefined && b !== undefined && a > b) onApply(b, a);
    else onApply(a, b);
  };
  const input = "h-10 w-full min-w-0 rounded-lg border border-white/15 bg-black px-3 text-sm text-white outline-none focus:border-accent";
  return (
    <form onSubmit={apply} className="mt-2 flex items-center gap-2">
      <input value={lo} onChange={(e) => setLo(e.target.value)} inputMode="numeric" placeholder="Min ₹" aria-label="Minimum price" className={input} />
      <span className="text-white/30">–</span>
      <input value={hi} onChange={(e) => setHi(e.target.value)} inputMode="numeric" placeholder="Max ₹" aria-label="Maximum price" className={input} />
      <button type="submit" className="h-10 shrink-0 rounded-lg bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20">
        Go
      </button>
    </form>
  );
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">{title}</p>
      <div>{children}</div>
    </div>
  );
}

function CheckRow({
  label,
  count,
  checked,
  onChange,
  indent,
}: {
  label: string;
  count?: number;
  checked: boolean;
  onChange: () => void;
  indent?: boolean;
}) {
  return (
    <label className={cn("flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm hover:bg-white/5", indent && "pl-7")}>
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 shrink-0 accent-[#c8ff00]" />
      <span className={cn("flex-1", checked ? "text-white" : "text-white/75")}>{label}</span>
      {count !== undefined && <span className="text-xs text-white/35">{count}</span>}
    </label>
  );
}
