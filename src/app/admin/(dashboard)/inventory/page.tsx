"use client";

import { Fragment, Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowLeftRight, Boxes, ChevronDown, ChevronRight, IndianRupee, PackageMinus, PackagePlus, SlidersHorizontal } from "lucide-react";
import { useCommerce } from "@/commerce/store";
import { LOCATION_TYPE, MOVEMENT_TYPE } from "@/commerce/labels";
import { lowStockProducts, stockByProduct, stockByProductLocation, stockStatus } from "@/commerce/selectors";
import type { MovementType } from "@/commerce/types";
import { StockModal, type StockModalRequest } from "@/admin/components/inventory/StockModals";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  SearchInput,
  Select,
  StatCard,
  Table,
  Tabs,
  Td,
  Th,
  formatDate,
} from "@/admin/ui";
import { cn, formatPrice } from "@/lib/utils";

type Tab = "levels" | "movements" | "low";

const STATUS_BADGE = {
  IN_STOCK: { label: "In stock", tone: "green" },
  LOW: { label: "Low", tone: "amber" },
  OUT: { label: "Out of stock", tone: "red" },
} as const;

export default function InventoryPage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Loading stock…</p>}>
      <InventoryScreen />
    </Suspense>
  );
}

function InventoryScreen() {
  const params = useSearchParams();
  const state = useCommerce();
  const [tab, setTab] = useState<Tab>("levels");
  const [modal, setModal] = useState<StockModalRequest | null>(null);
  const low = useMemo(() => lowStockProducts(state), [state]);

  return (
    <>
      <PageHeader
        title="Stock"
        subtitle="Stock for every product in each warehouse, godown, shop and floor"
        actions={
          <>
            <Button variant="secondary" onClick={() => setModal({ mode: "adjust" })}>
              <SlidersHorizontal className="h-4 w-4" /> Adjust
            </Button>
            <Button variant="secondary" onClick={() => setModal({ mode: "transfer" })}>
              <ArrowLeftRight className="h-4 w-4" /> Transfer
            </Button>
            <Button onClick={() => setModal({ mode: "receive" })}>
              <PackagePlus className="h-4 w-4" /> Receive stock
            </Button>
          </>
        }
      />

      <div className="mb-5">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "levels", label: "Stock levels" },
            { value: "movements", label: "Movements" },
            { value: "low", label: "Low stock", count: low.length },
          ]}
        />
      </div>

      {tab === "levels" && (
        <StockLevels
          key={params.toString()}
          initialProduct={params.get("product") ?? ""}
          initialLocation={params.get("location") ?? ""}
          initialFloor={params.get("floor") ?? ""}
          onAction={setModal}
        />
      )}
      {tab === "movements" && <Movements />}
      {tab === "low" && <LowStock items={low} onAction={setModal} />}

      <StockModal request={modal} onClose={() => setModal(null)} />
    </>
  );
}

/* ------------------------------------------------------------------ */

function StockLevels({
  initialProduct,
  initialLocation,
  initialFloor,
  onAction,
}: {
  initialProduct: string;
  initialLocation: string;
  initialFloor: string;
  onAction: (request: StockModalRequest) => void;
}) {
  const state = useCommerce();
  const initialName = state.products.find((p) => p.id === initialProduct)?.name ?? "";
  const [search, setSearch] = useState(initialName);
  const [categoryId, setCategoryId] = useState("");
  const [locationId, setLocationId] = useState(initialLocation);
  const [floorId, setFloorId] = useState(initialFloor);
  const [expanded, setExpanded] = useState<string | null>(initialProduct || null);

  const totals = useMemo(() => stockByProduct(state), [state]);
  const byLocation = useMemo(() => stockByProductLocation(state), [state]);

  const stats = useMemo(() => {
    let units = 0;
    let value = 0;
    let lowCount = 0;
    let outCount = 0;
    for (const p of state.products) {
      if (p.status === "ARCHIVED") continue;
      const qty = totals.get(p.id) ?? 0;
      units += qty;
      value += qty * p.costPrice;
      const status = stockStatus(qty, p.lowStockThreshold);
      if (status === "LOW") lowCount++;
      if (status === "OUT") outCount++;
    }
    return { units, value, lowCount, outCount };
  }, [state.products, totals]);

  const locations = locationId ? state.locations.filter((l) => l.id === locationId) : state.locations;
  const floorsOfLocation = state.floors.filter((f) => f.locationId === locationId);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products
      .filter((p) => p.status !== "ARCHIVED")
      .filter((p) => !categoryId || p.categoryId === categoryId || state.categories.find((c) => c.id === p.categoryId)?.parentId === categoryId)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
      .map((p) => {
        const floorQty = floorId ? state.stock.find((s) => s.productId === p.id && s.floorId === floorId)?.qty ?? 0 : null;
        return { product: p, total: totals.get(p.id) ?? 0, floorQty };
      })
      .filter((r) => !floorId || (r.floorQty ?? 0) > 0)
      .filter((r) => !locationId || floorId || (byLocation.get(r.product.id)?.get(locationId) ?? 0) > 0 || r.product.id === initialProduct)
      .sort((a, b) => a.product.name.localeCompare(b.product.name));
  }, [state, search, categoryId, locationId, floorId, totals, byLocation, initialProduct]);

  return (
    <>
      <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total units" value={stats.units.toLocaleString("en-IN")} icon={<Boxes className="h-5 w-5" />} tone="blue" />
        <StatCard label="Stock value (cost)" value={formatPrice(stats.value)} icon={<IndianRupee className="h-5 w-5" />} tone="green" />
        <StatCard label="Low stock" value={stats.lowCount} hint="At or below threshold" icon={<AlertTriangle className="h-5 w-5" />} tone="amber" />
        <StatCard label="Out of stock" value={stats.outCount} icon={<PackageMinus className="h-5 w-5" />} tone="red" />
      </div>

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-zinc-100 p-4 lg:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Search product or SKU" className="lg:flex-1" />
          <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="lg:w-48">
            <option value="">All categories</option>
            {state.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.parentId ? "— " : ""}
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            value={locationId}
            onChange={(e) => {
              setLocationId(e.target.value);
              setFloorId("");
            }}
            className="lg:w-48"
          >
            <option value="">All locations</option>
            {state.locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </Select>
          {locationId && (
            <Select value={floorId} onChange={(e) => setFloorId(e.target.value)} className="lg:w-56">
              <option value="">All floors</option>
              {floorsOfLocation.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
          )}
        </div>

        {rows.length === 0 ? (
          <EmptyState title="No products match" text="Try another search or clear the filters." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th className="w-8" />
                <Th>Product</Th>
                {floorId ? (
                  <Th className="text-right">On this floor</Th>
                ) : (
                  locations.map((l) => (
                    <Th key={l.id} className="text-right">
                      {l.name}
                    </Th>
                  ))
                )}
                <Th className="text-right">Total</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ product, total, floorQty }) => {
                const status = stockStatus(total, product.lowStockThreshold);
                const open = expanded === product.id;
                return (
                  <Fragment key={product.id}>
                    <tr className={cn("cursor-pointer hover:bg-zinc-50", open && "bg-zinc-50")} onClick={() => setExpanded(open ? null : product.id)}>
                      <Td className="text-zinc-400">{open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</Td>
                      <Td>
                        <div className="flex items-center gap-3">
                          {product.images[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={product.images[0]} alt="" className="h-9 w-9 rounded-md object-cover" />
                          ) : (
                            <div className="h-9 w-9 rounded-md bg-zinc-100" />
                          )}
                          <div className="min-w-0">
                            <p className="max-w-xs truncate font-medium text-zinc-900">{product.name}</p>
                            <p className="text-xs text-zinc-500">{product.sku}</p>
                          </div>
                        </div>
                      </Td>
                      {floorId ? (
                        <Td className="text-right font-medium">{floorQty}</Td>
                      ) : (
                        locations.map((l) => {
                          const qty = byLocation.get(product.id)?.get(l.id) ?? 0;
                          return (
                            <Td key={l.id} className={cn("text-right tabular-nums", qty === 0 && "text-zinc-300")}>
                              {qty}
                            </Td>
                          );
                        })
                      )}
                      <Td className="text-right font-semibold tabular-nums text-zinc-900">{total}</Td>
                      <Td>
                        <Badge tone={STATUS_BADGE[status].tone}>{STATUS_BADGE[status].label}</Badge>
                      </Td>
                      <Td className="text-right">
                        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          <Button size="sm" variant="ghost" onClick={() => onAction({ mode: "receive", productId: product.id, floorId: floorId || undefined })}>
                            Receive
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => onAction({ mode: "transfer", productId: product.id, floorId: floorId || undefined })}>
                            Transfer
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => onAction({ mode: "adjust", productId: product.id, floorId: floorId || undefined })}>
                            Adjust
                          </Button>
                        </div>
                      </Td>
                    </tr>
                    {open && (
                      <tr>
                        <Td colSpan={(floorId ? 1 : locations.length) + 5} className="bg-zinc-50/70">
                          <FloorBreakdown productId={product.id} onAction={onAction} />
                        </Td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}

function FloorBreakdown({ productId, onAction }: { productId: string; onAction: (request: StockModalRequest) => void }) {
  const state = useCommerce();
  return (
    <div className="grid gap-3 py-1 sm:grid-cols-2 xl:grid-cols-4">
      {state.locations.map((l) => {
        const floors = state.floors.filter((f) => f.locationId === l.id);
        const total = floors.reduce((sum, f) => sum + (state.stock.find((s) => s.productId === productId && s.floorId === f.id)?.qty ?? 0), 0);
        return (
          <div key={l.id} className="rounded-lg border border-zinc-200 bg-white p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-zinc-900">{l.name}</p>
              <Badge tone={LOCATION_TYPE[l.type].tone}>{LOCATION_TYPE[l.type].label}</Badge>
            </div>
            <ul className="space-y-1">
              {floors.map((f) => {
                const qty = state.stock.find((s) => s.productId === productId && s.floorId === f.id)?.qty ?? 0;
                return (
                  <li key={f.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className={cn("truncate", !f.active && "text-zinc-400 line-through")}>{f.name}</span>
                    <button
                      type="button"
                      onClick={() => onAction({ mode: "adjust", productId, floorId: f.id })}
                      title="Adjust count on this floor"
                      className={cn("rounded px-1.5 font-semibold tabular-nums hover:bg-zinc-100", qty === 0 ? "text-zinc-300" : "text-zinc-900")}
                    >
                      {qty}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 border-t border-zinc-100 pt-2 text-right text-xs text-zinc-500">
              Total <strong className="text-zinc-900">{total}</strong>
            </p>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Movements() {
  const state = useCommerce();
  const [type, setType] = useState<MovementType | "">("");
  const [locationId, setLocationId] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [limit, setLimit] = useState(200);

  const productMap = useMemo(() => new Map(state.products.map((p) => [p.id, p])), [state.products]);
  const floorMap = useMemo(() => new Map(state.floors.map((f) => [f.id, f])), [state.floors]);
  const locationMap = useMemo(() => new Map(state.locations.map((l) => [l.id, l])), [state.locations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.movements.filter((m) => {
      if (type && m.type !== type) return false;
      if (locationId && m.locationId !== locationId) return false;
      const day = m.createdAt.slice(0, 10);
      if (from && day < from) return false;
      if (to && day > to) return false;
      if (q) {
        const p = productMap.get(m.productId);
        const text = `${p?.name ?? ""} ${p?.sku ?? ""} ${m.ref}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [state.movements, type, locationId, search, from, to, productMap]);

  return (
    <Card padded={false}>
      <div className="grid gap-3 border-b border-zinc-100 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <SearchInput value={search} onChange={setSearch} placeholder="Product, SKU or reference" className="lg:col-span-2" />
        <Select value={type} onChange={(e) => setType(e.target.value as MovementType | "")}>
          <option value="">All types</option>
          {(Object.keys(MOVEMENT_TYPE) as MovementType[]).map((t) => (
            <option key={t} value={t}>
              {MOVEMENT_TYPE[t].label}
            </option>
          ))}
        </Select>
        <Select value={locationId} onChange={(e) => setLocationId(e.target.value)}>
          <option value="">All locations</option>
          {state.locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </Select>
        <div className="flex gap-2">
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No stock movements" text="Nothing matches these filters." />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Product</Th>
                <Th>Location · Floor</Th>
                <Th>Type</Th>
                <Th className="text-right">Qty</Th>
                <Th className="text-right">Balance</Th>
                <Th>Reference</Th>
                <Th>Note</Th>
                <Th>By</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, limit).map((m) => {
                const product = productMap.get(m.productId);
                return (
                  <tr key={m.id} className="hover:bg-zinc-50">
                    <Td className="whitespace-nowrap text-xs text-zinc-500">{formatDate(m.createdAt, true)}</Td>
                    <Td>
                      <p className="max-w-[220px] truncate font-medium text-zinc-900">{product?.name ?? "Deleted product"}</p>
                      <p className="text-xs text-zinc-500">{product?.sku}</p>
                    </Td>
                    <Td className="text-xs">
                      {locationMap.get(m.locationId)?.name ?? "—"} · {floorMap.get(m.floorId)?.name ?? "—"}
                    </Td>
                    <Td>
                      <Badge tone={MOVEMENT_TYPE[m.type].tone}>{MOVEMENT_TYPE[m.type].label}</Badge>
                    </Td>
                    <Td className={cn("text-right font-semibold tabular-nums", m.qty > 0 ? "text-emerald-600" : "text-red-600")}>
                      {m.qty > 0 ? `+${m.qty}` : m.qty}
                    </Td>
                    <Td className="text-right tabular-nums">{m.balanceAfter}</Td>
                    <Td className="whitespace-nowrap text-xs font-medium">{m.ref || "—"}</Td>
                    <Td className="max-w-[200px] truncate text-xs text-zinc-500">{m.note || "—"}</Td>
                    <Td className="whitespace-nowrap text-xs">{m.by}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <div className="flex items-center justify-between px-4 py-3 text-xs text-zinc-500">
            <span>
              Showing {Math.min(limit, filtered.length)} of {filtered.length}
            </span>
            {filtered.length > limit && (
              <Button size="sm" variant="secondary" onClick={() => setLimit((n) => n + 200)}>
                Show more
              </Button>
            )}
          </div>
        </>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */

function LowStock({
  items,
  onAction,
}: {
  items: ReturnType<typeof lowStockProducts>;
  onAction: (request: StockModalRequest) => void;
}) {
  const state = useCommerce();
  const byLocation = useMemo(() => stockByProductLocation(state), [state]);

  if (items.length === 0) {
    return (
      <Card>
        <EmptyState title="All products are well stocked" text="Nothing is at or below its low-stock threshold." />
      </Card>
    );
  }

  return (
    <Card padded={false}>
      <Table>
        <thead>
          <tr>
            <Th>Product</Th>
            <Th className="text-right">In stock</Th>
            <Th className="text-right">Threshold</Th>
            <Th>Where it is</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ product, qty }) => {
            const places = state.locations
              .map((l) => ({ location: l, qty: byLocation.get(product.id)?.get(l.id) ?? 0 }))
              .filter((x) => x.qty > 0);
            return (
              <tr key={product.id} className="hover:bg-zinc-50">
                <Td>
                  <Link href={`/admin/inventory?product=${product.id}`} className="font-medium text-zinc-900 hover:underline">
                    {product.name}
                  </Link>
                  <p className="text-xs text-zinc-500">{product.sku}</p>
                </Td>
                <Td className="text-right">
                  <Badge tone={qty === 0 ? "red" : "amber"}>{qty}</Badge>
                </Td>
                <Td className="text-right tabular-nums">{product.lowStockThreshold}</Td>
                <Td>
                  {places.length === 0 ? (
                    <span className="text-xs text-red-600">Nowhere: out of stock in every location</span>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {places.map(({ location, qty: n }) => (
                        <Badge key={location.id} tone={LOCATION_TYPE[location.type].tone}>
                          {location.name}: {n}
                        </Badge>
                      ))}
                    </div>
                  )}
                </Td>
                <Td className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button size="sm" onClick={() => onAction({ mode: "receive", productId: product.id })}>
                      Receive
                    </Button>
                    <Button size="sm" variant="secondary" disabled={qty === 0} onClick={() => onAction({ mode: "transfer", productId: product.id })}>
                      Transfer
                    </Button>
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </Card>
  );
}
