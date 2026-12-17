"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { IndianRupee, ReceiptText, Store, TrendingUp } from "lucide-react";
import { PAYMENT_METHOD } from "@/commerce/labels";
import { dayKey, isRevenue, itemCount } from "@/commerce/selectors";
import { useCommerce } from "@/commerce/store";
import type { PaymentMethod } from "@/commerce/types";
import { useStaffSession } from "@/admin/session";
import {
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  Input,
  PageHeader,
  SearchInput,
  Select,
  StatCard,
  Table,
  Td,
  Th,
  formatDate,
} from "@/admin/ui";
import { formatPrice } from "@/lib/utils";

export default function ShopSalesPage() {
  const state = useCommerce();
  const { can } = useStaffSession();
  const [shopId, setShopId] = useState("ALL");
  const [method, setMethod] = useState<"ALL" | PaymentMethod>("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [query, setQuery] = useState("");

  const shops = useMemo(() => state.locations.filter((l) => l.type === "SHOP"), [state.locations]);
  const allSales = useMemo(() => state.orders.filter((o) => o.channel === "SHOP"), [state.orders]);

  const stats = useMemo(() => {
    const today = dayKey(new Date().toISOString());
    const month = today.slice(0, 7);
    const valid = allSales.filter(isRevenue);
    const todaySales = valid.filter((o) => dayKey(o.createdAt) === today);
    const monthSales = valid.filter((o) => dayKey(o.createdAt).startsWith(month));
    return {
      today: todaySales.reduce((s, o) => s + o.total, 0),
      todayCount: todaySales.length,
      month: monthSales.reduce((s, o) => s + o.total, 0),
      monthCount: monthSales.length,
      average: monthSales.length ? Math.round(monthSales.reduce((s, o) => s + o.total, 0) / monthSales.length) : 0,
    };
  }, [allSales]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allSales.filter((o) => {
      const day = dayKey(o.createdAt);
      if (shopId !== "ALL" && o.locationId !== shopId) return false;
      if (method !== "ALL" && o.paymentMethod !== method) return false;
      if (from && day < from) return false;
      if (to && day > to) return false;
      if (q && !o.orderNumber.toLowerCase().includes(q) && !o.customer.name.toLowerCase().includes(q) && !o.customer.phone.includes(q)) return false;
      return true;
    });
  }, [allSales, shopId, method, from, to, query]);

  const summary = useMemo(() => {
    const byShop = new Map<string, { total: number; count: number }>();
    const byMethod = new Map<PaymentMethod, { total: number; count: number }>();
    for (const o of filtered.filter(isRevenue)) {
      const s = byShop.get(o.locationId ?? "") ?? { total: 0, count: 0 };
      byShop.set(o.locationId ?? "", { total: s.total + o.total, count: s.count + 1 });
      const m = byMethod.get(o.paymentMethod) ?? { total: 0, count: 0 };
      byMethod.set(o.paymentMethod, { total: m.total + o.total, count: m.count + 1 });
    }
    const grand = [...byShop.values()].reduce((s, v) => s + v.total, 0);
    return { byShop: [...byShop.entries()], byMethod: [...byMethod.entries()], grand };
  }, [filtered]);

  const shopName = (id: string | null) => state.locations.find((l) => l.id === id)?.name ?? "—";

  return (
    <>
      <PageHeader
        title="Shop Sales"
        subtitle="Counter sales made in your shops. Each bill already took its stock from the shop floor."
        actions={can("pos") && <ButtonLink href="/admin/pos" variant="accent">New bill</ButtonLink>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Today's sales" value={formatPrice(stats.today)} hint={`${stats.todayCount} bills`} icon={<IndianRupee className="h-5 w-5" />} tone="lime" />
        <StatCard label="This month" value={formatPrice(stats.month)} hint={`${stats.monthCount} bills`} icon={<TrendingUp className="h-5 w-5" />} tone="green" />
        <StatCard label="Bills (all time)" value={allSales.length} icon={<ReceiptText className="h-5 w-5" />} tone="blue" />
        <StatCard label="Average bill (month)" value={formatPrice(stats.average)} icon={<Store className="h-5 w-5" />} tone="violet" />
      </div>

      <Card className="mt-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput value={query} onChange={setQuery} placeholder="Invoice, customer or phone" className="lg:col-span-2" />
          <Select aria-label="Shop" value={shopId} onChange={(e) => setShopId(e.target.value)}>
            <option value="ALL">All shops</option>
            {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Select aria-label="Payment method" value={method} onChange={(e) => setMethod(e.target.value as "ALL" | PaymentMethod)}>
            <option value="ALL">All payments</option>
            {(["CASH", "UPI", "CARD"] as PaymentMethod[]).map((m) => <option key={m} value={m}>{PAYMENT_METHOD[m]}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <Input type="date" aria-label="From date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input type="date" aria-label="To date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card padded={false} title={`${filtered.length} bills`}>
          {filtered.length === 0 ? (
            <EmptyState title="No sales match these filters" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Invoice</Th><Th>Date</Th><Th>Shop</Th><Th>Items</Th><Th>Customer</Th><Th>Payment</Th><Th className="text-right">Total</Th><Th>Sold by</Th><Th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50">
                    <Td className="font-medium text-zinc-900">
                      {o.orderNumber}
                      {!isRevenue(o) && <Badge tone="red" className="ml-2">{o.status === "RETURNED" ? "Returned" : "Cancelled"}</Badge>}
                    </Td>
                    <Td className="whitespace-nowrap">{formatDate(o.createdAt, true)}</Td>
                    <Td>{shopName(o.locationId)}</Td>
                    <Td>{itemCount(o)}</Td>
                    <Td>
                      <p>{o.customer.name}</p>
                      {o.customer.phone && <p className="text-xs text-zinc-500">{o.customer.phone}</p>}
                    </Td>
                    <Td><Badge>{PAYMENT_METHOD[o.paymentMethod]}</Badge></Td>
                    <Td className="text-right font-semibold text-zinc-900">{formatPrice(o.total)}</Td>
                    <Td>{o.createdBy}</Td>
                    <Td><Link href={`/admin/invoice/${o.id}`} className="text-sm font-medium text-zinc-900 underline-offset-2 hover:underline">View</Link></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <div className="space-y-6">
          <Card title="Sales by shop">
            {summary.byShop.length === 0 ? <p className="text-sm text-zinc-500">No sales</p> : (
              <ul className="space-y-3">
                {summary.byShop.map(([id, v]) => (
                  <li key={id}>
                    <div className="flex justify-between text-sm"><span>{shopName(id)}</span><span className="font-semibold">{formatPrice(v.total)}</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-zinc-100">
                      <div className="h-1.5 rounded-full bg-lime-400" style={{ width: `${summary.grand ? (v.total / summary.grand) * 100 : 0}%` }} />
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">{v.count} bills</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="By payment method">
            {summary.byMethod.length === 0 ? <p className="text-sm text-zinc-500">No sales</p> : (
              <ul className="divide-y divide-zinc-100">
                {summary.byMethod.map(([m, v]) => (
                  <li key={m} className="flex justify-between py-2 text-sm">
                    <span>{PAYMENT_METHOD[m]} <span className="text-xs text-zinc-500">({v.count})</span></span>
                    <span className="font-semibold">{formatPrice(v.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
