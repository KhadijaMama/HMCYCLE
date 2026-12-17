"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  CalendarDays,
  IndianRupee,
  PackageCheck,
  PackagePlus,
  Plus,
  Store,
  Truck,
} from "lucide-react";
import { useCommerce } from "@/commerce/store";
import { LOCATION_TYPE, ORDER_STATUS, PAYMENT_METHOD, ROLE_LABEL } from "@/commerce/labels";
import {
  dailySales,
  dayKey,
  isRevenue,
  itemCount,
  lowStockProducts,
  stockByProductLocation,
} from "@/commerce/selectors";
import { useStaffSession } from "@/admin/session";
import { Badge, ButtonLink, Card, EmptyState, PageHeader, StatCard, formatDate } from "@/admin/ui";
import { DailySalesChart, Legend, SERIES } from "@/admin/components/overview/charts";
import { formatPrice } from "@/lib/utils";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function AdminDashboardPage() {
  const state = useCommerce();
  const { staff, can } = useStaffSession();

  const data = useMemo(() => {
    const today = dayKey(new Date().toISOString());
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const revenueOrders = state.orders.filter(isRevenue);
    const todayOrders = revenueOrders.filter((o) => dayKey(o.createdAt) === today);
    const monthOrders = revenueOrders.filter((o) => o.createdAt >= monthStart);
    const online = state.orders.filter((o) => o.channel === "ONLINE");
    const waiting = online.filter((o) => ["PLACED", "CONFIRMED", "PACKED"].includes(o.status));
    const inTransit = online.filter((o) => ["SHIPPED", "OUT_FOR_DELIVERY"].includes(o.status));
    const low = lowStockProducts(state);
    const totalUnits = state.stock.reduce((sum, s) => sum + s.qty, 0);

    const byLocation = new Map<string, number>();
    for (const inner of stockByProductLocation(state).values())
      for (const [loc, qty] of inner) byLocation.set(loc, (byLocation.get(loc) ?? 0) + qty);

    return {
      todayRevenue: todayOrders.reduce((s, o) => s + o.total, 0),
      todayCount: todayOrders.length,
      todayOnline: todayOrders.filter((o) => o.channel === "ONLINE").reduce((s, o) => s + o.total, 0),
      todayShop: todayOrders.filter((o) => o.channel === "SHOP").reduce((s, o) => s + o.total, 0),
      monthRevenue: monthOrders.reduce((s, o) => s + o.total, 0),
      monthCount: monthOrders.length,
      waiting,
      inTransit,
      low,
      totalUnits,
      daily: dailySales(state, 30),
      recentOnline: online.slice(0, 6),
      recentShop: state.orders.filter((o) => o.channel === "SHOP").slice(0, 6),
      locations: state.locations
        .filter((l) => l.active)
        .map((l) => ({ location: l, qty: byLocation.get(l.id) ?? 0 }))
        .sort((a, b) => b.qty - a.qty),
    };
  }, [state]);

  if (!staff) return null;

  const seesSales = can("orders") || can("sales") || can("reports");
  const quickActions = [
    can("pos") && { href: "/admin/pos", label: "New shop sale", icon: Store },
    can("products") && { href: "/admin/products/new", label: "Add product", icon: Plus },
    can("inventory") && { href: "/admin/inventory", label: "Receive stock", icon: PackagePlus },
    can("orders") && { href: "/admin/orders", label: "Process orders", icon: PackageCheck },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Store }[];

  const maxLocationQty = Math.max(1, ...data.locations.map((l) => l.qty));

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${staff.name.split(" ")[0]}`}
        subtitle={
          <>
            Signed in as {ROLE_LABEL[staff.role]} · {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
          </>
        }
        actions={quickActions.map((a, i) => (
          <ButtonLink key={a.href} href={a.href} variant={i === 0 ? "accent" : "secondary"}>
            <a.icon className="h-4 w-4" />
            {a.label}
          </ButtonLink>
        ))}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {seesSales && (
          <>
            <StatCard
              label="Today's revenue"
              value={formatPrice(data.todayRevenue)}
              hint={`${data.todayCount} sales · Online ${formatPrice(data.todayOnline)} · Shop ${formatPrice(data.todayShop)}`}
              icon={<IndianRupee className="h-5 w-5" />}
              tone="lime"
            />
            <StatCard
              label="This month"
              value={formatPrice(data.monthRevenue)}
              hint={`${data.monthCount} sales, cancelled and returned excluded`}
              icon={<CalendarDays className="h-5 w-5" />}
              tone="blue"
            />
          </>
        )}
        {can("orders") && (
          <StatCard
            label="Orders to process"
            value={data.waiting.length}
            hint="Placed, confirmed or packed"
            icon={<PackageCheck className="h-5 w-5" />}
            tone="violet"
          />
        )}
        {(can("orders") || can("deliveries")) && (
          <StatCard
            label="In transit"
            value={data.inTransit.length}
            hint="Shipped or out for delivery"
            icon={<Truck className="h-5 w-5" />}
            tone="amber"
          />
        )}
        {can("inventory") && (
          <>
            <StatCard
              label="Low stock products"
              value={data.low.length}
              hint={`${data.low.filter((l) => l.qty <= 0).length} out of stock`}
              icon={<AlertTriangle className="h-5 w-5" />}
              tone="red"
            />
            <StatCard
              label="Total stock"
              value={`${data.totalUnits.toLocaleString("en-IN")} units`}
              hint={`Across ${data.locations.length} locations`}
              icon={<Boxes className="h-5 w-5" />}
              tone="gray"
            />
          </>
        )}
      </div>

      {seesSales && (
        <Card
          className="mt-6"
          title="Sales, last 30 days"
          actions={
            <Legend
              items={[
                { label: "Online", color: SERIES.online },
                { label: "Shop", color: SERIES.shop },
              ]}
            />
          }
        >
          <DailySalesChart data={data.daily} />
        </Card>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {can("orders") && (
          <Card title="Recent online orders" actions={<ButtonLink href="/admin/orders" variant="ghost" size="sm">View all</ButtonLink>} padded={false}>
            {data.recentOnline.length === 0 ? (
              <EmptyState title="No online orders yet" />
            ) : (
              <ul className="divide-y divide-zinc-100">
                {data.recentOnline.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-zinc-50">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900">{o.orderNumber}</p>
                        <p className="truncate text-xs text-zinc-500">
                          {o.customer.name} · {itemCount(o)} items · {formatDate(o.createdAt, true)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold">{formatPrice(o.total)}</p>
                        <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {can("sales") && (
          <Card title="Recent shop sales" actions={<ButtonLink href="/admin/sales" variant="ghost" size="sm">View all</ButtonLink>} padded={false}>
            {data.recentShop.length === 0 ? (
              <EmptyState title="No shop sales yet" />
            ) : (
              <ul className="divide-y divide-zinc-100">
                {data.recentShop.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/invoice/${o.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-zinc-50">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900">{o.orderNumber}</p>
                        <p className="truncate text-xs text-zinc-500">
                          {state.locations.find((l) => l.id === o.locationId)?.name ?? "Shop"} · {o.customer.name || "Walk-in"} · {formatDate(o.createdAt, true)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold">{formatPrice(o.total)}</p>
                        <p className="text-xs text-zinc-500">{PAYMENT_METHOD[o.paymentMethod]}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {can("inventory") && (
          <Card title="Low stock" actions={<ButtonLink href="/admin/inventory" variant="ghost" size="sm">Open stock</ButtonLink>} padded={false}>
            {data.low.length === 0 ? (
              <EmptyState title="All products are well stocked" />
            ) : (
              <ul className="divide-y divide-zinc-100">
                {data.low.slice(0, 8).map(({ product, qty }) => (
                  <li key={product.id}>
                    <Link href={`/admin/inventory?product=${product.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-zinc-50">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-900">{product.name}</p>
                        <p className="text-xs text-zinc-500">{product.sku} · alert at {product.lowStockThreshold}</p>
                      </div>
                      <Badge tone={qty <= 0 ? "red" : "amber"}>{qty <= 0 ? "Out of stock" : `${qty} left`}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {can("inventory") && (
          <Card title="Stock by location">
            <ul className="space-y-4">
              {data.locations.map(({ location, qty }) => (
                <li key={location.id}>
                  <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium text-zinc-800">{location.name}</span>
                      <Badge tone={LOCATION_TYPE[location.type].tone}>{LOCATION_TYPE[location.type].label}</Badge>
                      {location.allowOnline && <span className="hidden text-xs text-zinc-500 sm:inline">ships online orders</span>}
                    </span>
                    <span className="shrink-0 font-semibold">{qty.toLocaleString("en-IN")} units</span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-100">
                    <div className="h-2 rounded-full" style={{ width: `${Math.max(2, (qty / maxLocationQty) * 100)}%`, background: SERIES.single }} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
