"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { useCommerce } from "@/commerce/store";
import { ORDER_STATUS, PAYMENT_METHOD } from "@/commerce/labels";
import { dayKey, isRevenue } from "@/commerce/selectors";
import type { OrderStatus, PaymentMethod } from "@/commerce/types";
import { Badge, Button, Card, Field, Input, PageHeader, StatCard, Table, Tabs, Td, Th } from "@/admin/ui";
import { BarList, DailySalesChart, Legend, SERIES, type DailyPoint } from "@/admin/components/overview/charts";
import { formatPrice } from "@/lib/utils";

type Preset = "7d" | "30d" | "month" | "lastMonth" | "custom";
type Channel = "ALL" | "ONLINE" | "SHOP";

function toKey(date: Date) {
  return dayKey(date.toISOString());
}

function presetRange(preset: Exclude<Preset, "custom">): [string, string] {
  const now = new Date();
  const today = toKey(now);
  if (preset === "7d") return [toKey(new Date(now.getTime() - 6 * 86_400_000)), today];
  if (preset === "30d") return [toKey(new Date(now.getTime() - 29 * 86_400_000)), today];
  if (preset === "month") return [toKey(new Date(now.getFullYear(), now.getMonth(), 1)), today];
  return [
    toKey(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    toKey(new Date(now.getFullYear(), now.getMonth(), 0)),
  ];
}

function daysBetween(from: string, to: string) {
  const out: string[] = [];
  const [fy, fm, fd] = from.split("-").map(Number);
  const cursor = new Date(fy, fm - 1, fd);
  let guard = 0;
  while (toKey(cursor) <= to && guard < 400) {
    out.push(toKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
    guard++;
  }
  return out;
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const state = useCommerce();
  const [preset, setPreset] = useState<Preset>("30d");
  const [custom, setCustom] = useState<[string, string]>(() => presetRange("30d"));
  const [channel, setChannel] = useState<Channel>("ALL");

  const [from, to] = preset === "custom" ? custom : presetRange(preset);

  const report = useMemo(() => {
    const inRange = state.orders.filter((o) => {
      const key = dayKey(o.createdAt);
      return key >= from && key <= to && (channel === "ALL" || o.channel === channel);
    });
    const revenueOrders = inRange.filter(isRevenue);
    const productMap = new Map(state.products.map((p) => [p.id, p]));
    const floorLoc = new Map(state.floors.map((f) => [f.id, f.locationId]));

    let revenue = 0;
    let units = 0;
    let discount = 0;
    let cost = 0;
    let shipping = 0;
    const byCategory = new Map<string, number>();
    const byBrand = new Map<string, number>();
    const byLocation = new Map<string, number>();
    const byPayment = new Map<PaymentMethod, { count: number; value: number }>();
    const top = new Map<string, { name: string; sku: string; units: number; revenue: number; profit: number }>();

    for (const order of revenueOrders) {
      revenue += order.total;
      discount += order.discount;
      shipping += order.shipping;
      const pay = byPayment.get(order.paymentMethod) ?? { count: 0, value: 0 };
      pay.count += 1;
      pay.value += order.total;
      byPayment.set(order.paymentMethod, pay);
      for (const item of order.items) {
        const product = productMap.get(item.productId);
        const line = item.price * item.qty;
        const lineCost = (product?.costPrice ?? 0) * item.qty;
        units += item.qty;
        cost += lineCost;
        if (product) {
          byCategory.set(product.categoryId, (byCategory.get(product.categoryId) ?? 0) + line);
          byBrand.set(product.brandId, (byBrand.get(product.brandId) ?? 0) + line);
        }
        if (order.channel === "SHOP" && order.locationId) {
          byLocation.set(order.locationId, (byLocation.get(order.locationId) ?? 0) + line);
        } else {
          for (const a of item.allocations) {
            const loc = floorLoc.get(a.floorId);
            if (loc) byLocation.set(loc, (byLocation.get(loc) ?? 0) + item.price * a.qty);
          }
        }
        const row = top.get(item.productId) ?? { name: item.name, sku: item.sku, units: 0, revenue: 0, profit: 0 };
        row.units += item.qty;
        row.revenue += line;
        row.profit += line - lineCost;
        top.set(item.productId, row);
      }
    }

    const statusCounts = new Map<OrderStatus, { count: number; value: number }>();
    for (const order of inRange) {
      const row = statusCounts.get(order.status) ?? { count: 0, value: 0 };
      row.count += 1;
      row.value += order.total;
      statusCounts.set(order.status, row);
    }
    const lost = inRange.filter((o) => !isRevenue(o));

    const index = new Map<string, number>();
    const daily: DailyPoint[] = daysBetween(from, to).map((day, i) => {
      index.set(day, i);
      return { day, online: 0, shop: 0, orders: 0 };
    });
    for (const order of revenueOrders) {
      const i = index.get(dayKey(order.createdAt));
      if (i === undefined) continue;
      daily[i][order.channel === "ONLINE" ? "online" : "shop"] += order.total;
      daily[i].orders += 1;
    }

    const named = (map: Map<string, number>, names: Map<string, string>) =>
      [...map.entries()]
        .map(([id, value]) => ({ label: names.get(id) ?? "Unknown", value }))
        .sort((a, b) => b.value - a.value);

    return {
      revenue,
      orders: revenueOrders.length,
      units,
      discount,
      profit: revenue - shipping - cost,
      avg: revenueOrders.length ? Math.round(revenue / revenueOrders.length) : 0,
      daily,
      categories: named(byCategory, new Map(state.categories.map((c) => [c.id, c.name]))),
      brands: named(byBrand, new Map(state.brands.map((b) => [b.id, b.name]))).slice(0, 8),
      locations: named(byLocation, new Map(state.locations.map((l) => [l.id, l.name]))),
      payments: [...byPayment.entries()]
        .map(([method, v]) => ({ label: PAYMENT_METHOD[method], value: v.value, hint: `${v.count} orders` }))
        .sort((a, b) => b.value - a.value),
      top: [...top.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
      statuses: (Object.keys(ORDER_STATUS) as OrderStatus[])
        .map((status) => ({ status, ...(statusCounts.get(status) ?? { count: 0, value: 0 }) }))
        .filter((s) => s.count > 0),
      lostCount: lost.length,
      lostValue: lost.reduce((s, o) => s + o.total, 0),
    };
  }, [state, from, to, channel]);

  const exportTop = () =>
    downloadCsv(`top-products_${from}_${to}.csv`, [
      ["Product", "SKU", "Units", "Revenue", "Profit"],
      ...report.top.map((r) => [r.name, r.sku, r.units, r.revenue, r.profit]),
    ]);

  const exportDaily = () =>
    downloadCsv(`daily-sales_${from}_${to}.csv`, [
      ["Date", "Online", "Shop", "Total", "Orders"],
      ...report.daily.map((d) => [d.day, d.online, d.shop, d.online + d.shop, d.orders]),
    ]);

  return (
    <>
      <PageHeader title="Reports" subtitle="Sales, profit and product performance across online orders and shop sales" />

      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <Tabs
            value={preset}
            onChange={(value) => {
              if (value === "custom") setCustom([from, to]);
              setPreset(value);
            }}
            tabs={[
              { value: "7d", label: "7 days" },
              { value: "30d", label: "30 days" },
              { value: "month", label: "This month" },
              { value: "lastMonth", label: "Last month" },
              { value: "custom", label: "Custom" },
            ]}
          />
          {preset === "custom" && (
            <div className="flex gap-2">
              <Field label="From">
                <Input type="date" value={custom[0]} max={custom[1]} onChange={(e) => setCustom([e.target.value, custom[1]])} />
              </Field>
              <Field label="To">
                <Input type="date" value={custom[1]} min={custom[0]} onChange={(e) => setCustom([custom[0], e.target.value])} />
              </Field>
            </div>
          )}
        </div>
        <Tabs
          value={channel}
          onChange={setChannel}
          tabs={[
            { value: "ALL", label: "All sales" },
            { value: "ONLINE", label: "Online" },
            { value: "SHOP", label: "Shop" },
          ]}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Revenue" value={formatPrice(report.revenue)} hint="Cancelled and returned excluded" tone="lime" />
        <StatCard label="Orders" value={report.orders} hint={`${report.units} units sold`} />
        <StatCard label="Average order" value={formatPrice(report.avg)} />
        <StatCard label="Gross profit" value={formatPrice(report.profit)} hint="Revenue minus shipping and product cost" tone="green" />
        <StatCard label="Discounts given" value={formatPrice(report.discount)} hint="Coupons and counter discounts" tone="amber" />
        <StatCard label="Cancelled / returned" value={formatPrice(report.lostValue)} hint={`${report.lostCount} orders`} tone="red" />
      </div>

      <Card
        className="mt-6"
        title="Sales over time"
        actions={
          <div className="flex items-center gap-3">
            <Legend
              items={[
                ...(channel !== "SHOP" ? [{ label: "Online", color: SERIES.online }] : []),
                ...(channel !== "ONLINE" ? [{ label: "Shop", color: SERIES.shop }] : []),
              ]}
            />
            <Button variant="secondary" size="sm" onClick={exportDaily}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
          </div>
        }
      >
        <DailySalesChart data={report.daily} show={{ online: channel !== "SHOP", shop: channel !== "ONLINE" }} />
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Sales by category">
          <BarList rows={report.categories} />
        </Card>
        <Card title="Sales by brand (top 8)">
          <BarList rows={report.brands} />
        </Card>
        <Card title="Sales by location">
          <p className="-mt-1 mb-4 text-xs text-zinc-500">Shop sales count where they were sold. Online orders count the location the stock was picked from.</p>
          <BarList rows={report.locations} />
        </Card>
        <Card title="Payment methods">
          <BarList rows={report.payments} />
        </Card>
      </div>

      <Card
        className="mt-6"
        title="Top 10 products"
        padded={false}
        actions={
          <Button variant="secondary" size="sm" onClick={exportTop} disabled={report.top.length === 0}>
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
        }
      >
        <Table>
          <thead>
            <tr>
              <Th>#</Th>
              <Th>Product</Th>
              <Th className="text-right">Units</Th>
              <Th className="text-right">Revenue</Th>
              <Th className="text-right">Profit</Th>
              <Th className="text-right">Margin</Th>
            </tr>
          </thead>
          <tbody>
            {report.top.length === 0 && (
              <tr>
                <Td colSpan={6} className="py-10 text-center text-zinc-500">No sales in this period</Td>
              </tr>
            )}
            {report.top.map((row, i) => (
              <tr key={row.sku + i}>
                <Td className="text-zinc-400">{i + 1}</Td>
                <Td>
                  <p className="font-medium text-zinc-900">{row.name}</p>
                  <p className="text-xs text-zinc-500">{row.sku}</p>
                </Td>
                <Td className="text-right">{row.units}</Td>
                <Td className="text-right font-medium">{formatPrice(row.revenue)}</Td>
                <Td className="text-right">{formatPrice(row.profit)}</Td>
                <Td className="text-right">{row.revenue ? Math.round((row.profit / row.revenue) * 100) : 0}%</Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="px-5 py-3 text-xs text-zinc-500">Revenue here is before order-level discounts and shipping.</p>
      </Card>

      <Card className="mt-6" title="Orders by status" padded={false}>
        <Table>
          <thead>
            <tr>
              <Th>Status</Th>
              <Th className="text-right">Orders</Th>
              <Th className="text-right">Value</Th>
            </tr>
          </thead>
          <tbody>
            {report.statuses.length === 0 && (
              <tr>
                <Td colSpan={3} className="py-10 text-center text-zinc-500">No orders in this period</Td>
              </tr>
            )}
            {report.statuses.map((s) => (
              <tr key={s.status}>
                <Td><Badge tone={ORDER_STATUS[s.status].tone}>{ORDER_STATUS[s.status].label}</Badge></Td>
                <Td className="text-right">{s.count}</Td>
                <Td className="text-right">{formatPrice(s.value)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
