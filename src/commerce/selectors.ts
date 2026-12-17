/**
 * Read-only helpers that turn raw state into what screens show.
 * Call them inside useMemo so they only rerun when state changes.
 */

import type { CommerceState, Location, Order, Product } from "./types";

export type StockStatus = "IN_STOCK" | "LOW" | "OUT";

export function stockStatus(qty: number, threshold: number): StockStatus {
  if (qty <= 0) return "OUT";
  if (qty <= threshold) return "LOW";
  return "IN_STOCK";
}

/** Total units per product, keyed by product id. */
export function stockByProduct(s: CommerceState) {
  const map = new Map<string, number>();
  for (const level of s.stock) map.set(level.productId, (map.get(level.productId) ?? 0) + level.qty);
  return map;
}

/** Units per product per location: map[productId][locationId]. */
export function stockByProductLocation(s: CommerceState) {
  const floorLoc = new Map(s.floors.map((f) => [f.id, f.locationId]));
  const map = new Map<string, Map<string, number>>();
  for (const level of s.stock) {
    const loc = floorLoc.get(level.floorId);
    if (!loc) continue;
    const inner = map.get(level.productId) ?? new Map<string, number>();
    inner.set(loc, (inner.get(loc) ?? 0) + level.qty);
    map.set(level.productId, inner);
  }
  return map;
}

export function lowStockProducts(s: CommerceState) {
  const totals = stockByProduct(s);
  return s.products
    .filter((p) => p.status === "ACTIVE")
    .map((p) => ({ product: p, qty: totals.get(p.id) ?? 0 }))
    .filter(({ product, qty }) => qty <= product.lowStockThreshold)
    .sort((a, b) => a.qty - b.qty);
}

export function floorsOf(s: CommerceState, locationId: string) {
  return s.floors.filter((f) => f.locationId === locationId);
}

export function floorLabel(s: CommerceState, floorId: string) {
  const floor = s.floors.find((f) => f.id === floorId);
  const location = s.locations.find((l) => l.id === floor?.locationId);
  return floor ? `${location?.name ?? ""} · ${floor.name}` : "Unknown floor";
}

export function locationById(s: CommerceState, id: string | null): Location | undefined {
  return s.locations.find((l) => l.id === id);
}

export function productById(s: CommerceState, id: string): Product | undefined {
  return s.products.find((p) => p.id === id);
}

/** Orders that count as revenue (not cancelled or returned). */
export function isRevenue(order: Order) {
  return order.status !== "CANCELLED" && order.status !== "RETURNED";
}

export function dayKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Revenue per day for the last `days` days, split by channel. */
export function dailySales(s: CommerceState, days: number) {
  const out: { day: string; online: number; shop: number; orders: number }[] = [];
  const index = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const key = dayKey(new Date(Date.now() - i * 86_400_000).toISOString());
    index.set(key, out.length);
    out.push({ day: key, online: 0, shop: 0, orders: 0 });
  }
  for (const order of s.orders) {
    if (!isRevenue(order)) continue;
    const i = index.get(dayKey(order.createdAt));
    if (i === undefined) continue;
    out[i][order.channel === "ONLINE" ? "online" : "shop"] += order.total;
    out[i].orders += 1;
  }
  return out;
}

export function customerOrders(s: CommerceState, customerId: string) {
  return s.orders.filter((o) => o.customerId === customerId);
}

export function itemCount(order: Order) {
  return order.items.reduce((sum, i) => sum + i.qty, 0);
}
