"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { MOVEMENT_TYPE, PRODUCT_STATUS } from "@/commerce/labels";
import { floorLabel, isRevenue, stockStatus } from "@/commerce/selectors";
import { useCommerce } from "@/commerce/store";
import { ProductForm } from "@/admin/components/catalog/ProductForm";
import {
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  PageHeader,
  formatDate,
} from "@/admin/ui";
import { formatPrice } from "@/lib/utils";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const state = useCommerce();
  const product = state.products.find((p) => p.id === id);

  const byLocation = useMemo(() => {
    return state.locations
      .map((loc) => {
        const floors = state.floors
          .filter((f) => f.locationId === loc.id)
          .map((f) => ({
            floor: f,
            qty: state.stock.find((s) => s.productId === id && s.floorId === f.id)?.qty ?? 0,
          }));
        return { location: loc, floors, total: floors.reduce((sum, f) => sum + f.qty, 0) };
      })
      .filter((l) => l.floors.length > 0);
  }, [state.locations, state.floors, state.stock, id]);

  const total = byLocation.reduce((sum, l) => sum + l.total, 0);

  const movements = useMemo(
    () => state.movements.filter((m) => m.productId === id).slice(0, 10),
    [state.movements, id],
  );

  const sales = useMemo(() => {
    let online = 0;
    let shop = 0;
    let revenue = 0;
    for (const order of state.orders) {
      if (!isRevenue(order)) continue;
      for (const item of order.items) {
        if (item.productId !== id) continue;
        if (order.channel === "ONLINE") online += item.qty;
        else shop += item.qty;
        revenue += item.price * item.qty;
      }
    }
    return { online, shop, revenue };
  }, [state.orders, id]);

  if (!product) {
    return (
      <Card>
        <EmptyState
          title="Product not found"
          text="It may have been deleted."
          action={<ButtonLink href="/admin/products">Back to products</ButtonLink>}
        />
      </Card>
    );
  }

  const status = stockStatus(total, product.lowStockThreshold);

  return (
    <>
      <PageHeader
        title={product.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <span>{product.sku}</span>
            <Badge tone={PRODUCT_STATUS[product.status].tone}>{PRODUCT_STATUS[product.status].label}</Badge>
            <span>Last updated {formatDate(product.updatedAt, true)}</span>
          </span>
        }
        back={{ href: "/admin/products", label: "Products" }}
        actions={
          product.status === "ACTIVE" && (
            <ButtonLink href={`/products/${product.slug}`} variant="secondary">
              <ExternalLink className="h-4 w-4" /> View on shop
            </ButtonLink>
          )
        }
      />

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card
          title="Stock by location"
          className="lg:col-span-2"
          actions={
            <Link href={`/admin/inventory?product=${product.id}`} className="text-xs font-medium text-zinc-600 hover:text-zinc-900">
              Manage stock →
            </Link>
          }
        >
          <div className="mb-4 flex items-center gap-3">
            <p className="text-3xl font-bold text-zinc-900">{total}</p>
            <div>
              <p className="text-xs text-zinc-500">units in total</p>
              <Badge tone={status === "OUT" ? "red" : status === "LOW" ? "amber" : "green"}>
                {status === "OUT" ? "Out of stock" : status === "LOW" ? `Low (alert at ${product.lowStockThreshold})` : "In stock"}
              </Badge>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {byLocation.map(({ location, floors, total: locTotal }) => (
              <div key={location.id} className="rounded-lg border border-zinc-200 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-zinc-900">{location.name}</p>
                  <span className="text-sm font-bold">{locTotal}</span>
                </div>
                <ul className="mt-2 space-y-1">
                  {floors.map(({ floor, qty }) => (
                    <li key={floor.id} className="flex justify-between gap-2 text-xs text-zinc-600">
                      <span className="truncate">{floor.name}</span>
                      <span className={qty === 0 ? "text-zinc-400" : "font-medium text-zinc-900"}>{qty}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Sales">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-zinc-500">Sold online</dt>
              <dd className="font-semibold">{sales.online} units</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500">Sold in shops</dt>
              <dd className="font-semibold">{sales.shop} units</dd>
            </div>
            <div className="flex justify-between border-t border-zinc-100 pt-3">
              <dt className="text-zinc-500">Revenue</dt>
              <dd className="font-semibold">{formatPrice(sales.revenue)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-zinc-400">Cancelled and returned orders are not counted.</p>
        </Card>
      </div>

      <ProductForm key={product.id} product={product} />

      <Card title="Recent stock movements" className="mt-6" padded={false}>
        {movements.length === 0 ? (
          <EmptyState title="No stock movements yet" />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {movements.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
                <Badge tone={MOVEMENT_TYPE[m.type].tone}>{MOVEMENT_TYPE[m.type].label}</Badge>
                <span className={m.qty > 0 ? "font-semibold text-emerald-700" : "font-semibold text-red-600"}>
                  {m.qty > 0 ? `+${m.qty}` : m.qty}
                </span>
                <span className="text-zinc-600">{floorLabel(state, m.floorId)}</span>
                <span className="text-xs text-zinc-400">
                  {m.ref} {m.note && `· ${m.note}`}
                </span>
                <span className="ml-auto text-xs text-zinc-500">
                  {formatDate(m.createdAt, true)} · {m.by} · balance {m.balanceAfter}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
