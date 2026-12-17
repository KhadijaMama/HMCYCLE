"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteProduct, setProductStatus } from "@/commerce/actions";
import { PRODUCT_STATUS } from "@/commerce/labels";
import { stockByProduct, stockStatus, type StockStatus } from "@/commerce/selectors";
import { useCommerce } from "@/commerce/store";
import type { Product, ProductStatus } from "@/commerce/types";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  ConfirmModal,
  EmptyState,
  PageHeader,
  SearchInput,
  Select,
  Table,
  Td,
  Th,
  useNotify,
} from "@/admin/ui";
import { formatPrice } from "@/lib/utils";

const STOCK_BADGE: Record<StockStatus, { label: string; tone: "green" | "amber" | "red" }> = {
  IN_STOCK: { label: "In stock", tone: "green" },
  LOW: { label: "Low", tone: "amber" },
  OUT: { label: "Out of stock", tone: "red" },
};

export default function ProductsPage() {
  const state = useCommerce();
  const notify = useNotify();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [status, setStatus] = useState<"" | ProductStatus>("");
  const [stock, setStock] = useState<"" | StockStatus>("");
  const [toDelete, setToDelete] = useState<Product | null>(null);

  const totals = useMemo(() => stockByProduct(state), [state]);
  const categoryName = useMemo(() => {
    const map = new Map(state.categories.map((c) => [c.id, c]));
    return (id: string) => {
      const c = map.get(id);
      if (!c) return "—";
      const parent = c.parentId ? map.get(c.parentId) : undefined;
      return parent ? `${parent.name} › ${c.name}` : c.name;
    };
  }, [state.categories]);
  const brandName = useMemo(() => {
    const map = new Map(state.brands.map((b) => [b.id, b.name]));
    return (id: string) => map.get(id) ?? "—";
  }, [state.brands]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.products.filter((p) => {
      if (q && !`${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(q)) return false;
      if (category && p.categoryId !== category) {
        const cat = state.categories.find((c) => c.id === p.categoryId);
        if (cat?.parentId !== category) return false;
      }
      if (brand && p.brandId !== brand) return false;
      if (status && p.status !== status) return false;
      if (stock && stockStatus(totals.get(p.id) ?? 0, p.lowStockThreshold) !== stock) return false;
      return true;
    });
  }, [state.products, state.categories, query, category, brand, status, stock, totals]);

  const counts = useMemo(() => {
    let low = 0;
    let out = 0;
    for (const p of state.products) {
      if (p.status !== "ACTIVE") continue;
      const s = stockStatus(totals.get(p.id) ?? 0, p.lowStockThreshold);
      if (s === "LOW") low++;
      if (s === "OUT") out++;
    }
    return {
      total: state.products.length,
      active: state.products.filter((p) => p.status === "ACTIVE").length,
      low,
      out,
    };
  }, [state.products, totals]);

  const filtersOn = query || category || brand || status || stock;

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={`${counts.total} products · ${counts.active} active · ${counts.low} low stock · ${counts.out} out of stock`}
        actions={
          <ButtonLink href="/admin/products/new">
            <Plus className="h-4 w-4" /> Add product
          </ButtonLink>
        }
      />

      <Card padded={false}>
        <div className="grid gap-3 border-b border-zinc-100 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, SKU or barcode" className="sm:col-span-2" />
          <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            <option value="">All categories</option>
            {state.categories.map((c) => (
              <option key={c.id} value={c.id}>{categoryName(c.id)}</option>
            ))}
          </Select>
          <Select value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Brand">
            <option value="">All brands</option>
            {state.brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value as "" | ProductStatus)} aria-label="Status">
            <option value="">All statuses</option>
            {(Object.keys(PRODUCT_STATUS) as ProductStatus[]).map((s) => (
              <option key={s} value={s}>{PRODUCT_STATUS[s].label}</option>
            ))}
          </Select>
          <Select value={stock} onChange={(e) => setStock(e.target.value as "" | StockStatus)} aria-label="Stock">
            <option value="">All stock levels</option>
            <option value="IN_STOCK">In stock</option>
            <option value="LOW">Low stock</option>
            <option value="OUT">Out of stock</option>
          </Select>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title={filtersOn ? "No products match these filters" : "No products yet"}
            text={filtersOn ? "Try a different search or clear the filters." : "Add your first bicycle or accessory."}
            action={
              filtersOn ? (
                <Button variant="secondary" onClick={() => { setQuery(""); setCategory(""); setBrand(""); setStatus(""); setStock(""); }}>
                  Clear filters
                </Button>
              ) : (
                <ButtonLink href="/admin/products/new">Add product</ButtonLink>
              )
            }
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Category</Th>
                <Th>Brand</Th>
                <Th className="text-right">Price</Th>
                <Th className="text-right">Stock</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const qty = totals.get(p.id) ?? 0;
                const s = STOCK_BADGE[stockStatus(qty, p.lowStockThreshold)];
                return (
                  <tr key={p.id} className="hover:bg-zinc-50">
                    <Td>
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                          {p.images[0] && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="line-clamp-1 font-medium text-zinc-900">{p.name}</p>
                          <p className="text-xs text-zinc-500">{p.sku}</p>
                        </div>
                      </Link>
                    </Td>
                    <Td className="whitespace-nowrap">{categoryName(p.categoryId)}</Td>
                    <Td className="whitespace-nowrap">{brandName(p.brandId)}</Td>
                    <Td className="whitespace-nowrap text-right">
                      <p className="font-medium text-zinc-900">{formatPrice(p.price)}</p>
                      {p.mrp > p.price && <p className="text-xs text-zinc-400 line-through">{formatPrice(p.mrp)}</p>}
                    </Td>
                    <Td className="whitespace-nowrap text-right">
                      <p className="font-semibold text-zinc-900">{qty}</p>
                      <Badge tone={s.tone}>{s.label}</Badge>
                    </Td>
                    <Td>
                      <Badge tone={PRODUCT_STATUS[p.status].tone}>{PRODUCT_STATUS[p.status].label}</Badge>
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <ButtonLink href={`/admin/products/${p.id}`} variant="ghost" size="sm" className="px-2">
                          <Pencil className="h-4 w-4" />
                          <span className="sr-only">Edit</span>
                        </ButtonLink>
                        {p.status === "ARCHIVED" ? (
                          <Button variant="ghost" size="sm" className="px-2" title="Make active"
                            onClick={() => notify(setProductStatus(p.id, "ACTIVE"), `${p.name} is active again`)}>
                            <ArchiveRestore className="h-4 w-4" />
                            <span className="sr-only">Activate</span>
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm" className="px-2" title="Archive"
                            onClick={() => notify(setProductStatus(p.id, "ARCHIVED"), `${p.name} archived`)}>
                            <Archive className="h-4 w-4" />
                            <span className="sr-only">Archive</span>
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" className="px-2 text-red-600 hover:bg-red-50 hover:text-red-700" title="Delete"
                          onClick={() => setToDelete(p)}>
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
        {rows.length > 0 && (
          <p className="px-4 py-3 text-xs text-zinc-500">
            Showing {rows.length} of {state.products.length} products
          </p>
        )}
      </Card>

      <ConfirmModal
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title="Delete product?"
        message={
          <>
            <strong>{toDelete?.name}</strong> will be removed for good. Products with orders or stock cannot be deleted; archive them instead.
          </>
        }
        onConfirm={() => {
          if (toDelete) notify(deleteProduct(toDelete.id), "Product deleted");
          setToDelete(null);
        }}
      />
    </>
  );
}
