"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useCommerce } from "@/commerce/store";
import { Button, Input } from "@/admin/ui";

export const LINKS_LIST_ID = "website-internal-links";

/** One <datalist> of internal links, rendered once on the page. */
export function InternalLinksDatalist() {
  const state = useCommerce();
  const links = [
    "/",
    "/products",
    "/products?sort=newest",
    "/products?sort=popular",
    "/brands",
    "/accessories",
    "/blog",
    "/shop-by-age",
    "/find-your-ride",
    "/test-ride",
    "/service",
    "/contact",
    "/track-order",
    ...state.categories.filter((c) => c.active).map((c) => `/categories/${c.slug}`),
    ...state.brands.filter((b) => b.active).map((b) => `/brands/${b.slug}`),
    ...state.content.pages.filter((p) => p.status === "PUBLISHED").map((p) => `/${p.slug}`),
  ];
  return (
    <datalist id={LINKS_LIST_ID}>
      {Array.from(new Set(links)).map((href) => (
        <option key={href} value={href} />
      ))}
    </datalist>
  );
}

/** Text input that suggests internal links but accepts any URL. */
export function LinkInput({ value, onChange, placeholder = "/products" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <Input list={LINKS_LIST_ID} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />;
}

export function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** A list of cards (slides, banners, items) with move up / down and remove. */
export function ListEditor<T extends { id: string }>({
  items,
  onChange,
  onAdd,
  addLabel,
  itemLabel,
  render,
  emptyText = "Nothing added yet.",
}: {
  items: T[];
  onChange: (items: T[]) => void;
  onAdd: () => void;
  addLabel: string;
  itemLabel: (item: T, index: number) => string;
  render: (item: T, update: (patch: Partial<T>) => void) => ReactNode;
  emptyText?: string;
}) {
  return (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-sm text-zinc-500">{emptyText}</p>}
      {items.map((item, i) => (
        <div key={item.id} className="rounded-xl border border-zinc-200 bg-zinc-50/60">
          <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-3 py-2">
            <p className="min-w-0 truncate text-xs font-semibold text-zinc-700">
              {i + 1}. {itemLabel(item, i)}
            </p>
            <div className="flex shrink-0 items-center gap-0.5">
              <Button size="sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))}>
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="ghost" aria-label="Move down" disabled={i === items.length - 1} onClick={() => onChange(move(items, i, i + 1))}>
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="ghost" aria-label="Remove" onClick={() => onChange(items.filter((x) => x.id !== item.id))}>
                <Trash2 className="h-3.5 w-3.5 text-red-600" />
              </Button>
            </div>
          </div>
          <div className="space-y-3 p-3">
            {render(item, (patch) => onChange(items.map((x) => (x.id === item.id ? { ...x, ...patch } : x))))}
          </div>
        </div>
      ))}
      <Button size="sm" variant="secondary" onClick={onAdd}>
        <Plus className="h-3.5 w-3.5" /> {addLabel}
      </Button>
    </div>
  );
}
