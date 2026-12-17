"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from "@/commerce/labels";
import { itemCount } from "@/commerce/selectors";
import { useCommerce } from "@/commerce/store";
import type { OrderStatus, PaymentStatus } from "@/commerce/types";
import {
  Badge,
  Card,
  EmptyState,
  Input,
  PageHeader,
  SearchInput,
  Select,
  Table,
  Tabs,
  Td,
  Th,
  formatDate,
} from "@/admin/ui";
import { formatPrice } from "@/lib/utils";

type TabValue = "ALL" | OrderStatus;

const STATUS_TABS: OrderStatus[] = [
  "PLACED",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

export default function OrdersPage() {
  const state = useCommerce();
  const [tab, setTab] = useState<TabValue>("ALL");
  const [query, setQuery] = useState("");
  const [payment, setPayment] = useState<"ALL" | PaymentStatus>("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const online = useMemo(() => state.orders.filter((o) => o.channel === "ONLINE"), [state.orders]);

  const counts = useMemo(() => {
    const map = new Map<OrderStatus, number>();
    for (const o of online) map.set(o.status, (map.get(o.status) ?? 0) + 1);
    return map;
  }, [online]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const fromIso = from ? new Date(`${from}T00:00:00`).toISOString() : "";
    const toIso = to ? new Date(`${to}T23:59:59.999`).toISOString() : "";
    return online.filter((o) => {
      if (tab !== "ALL" && o.status !== tab) return false;
      if (payment !== "ALL" && o.paymentStatus !== payment) return false;
      if (fromIso && o.createdAt < fromIso) return false;
      if (toIso && o.createdAt > toIso) return false;
      if (!q) return true;
      return [o.orderNumber, o.customer.name, o.customer.phone, o.customer.email].some((v) =>
        v.toLowerCase().includes(q),
      );
    });
  }, [online, tab, payment, from, to, query]);

  const filteredTotal = filtered.reduce((sum, o) => sum + o.total, 0);

  return (
    <>
      <PageHeader
        title="Online Orders"
        subtitle="Orders placed on the website. Open an order to confirm, pack, ship or cancel it."
      />

      <div className="mb-4">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "ALL" as TabValue, label: "All", count: online.length },
            ...STATUS_TABS.map((s) => ({
              value: s as TabValue,
              label: ORDER_STATUS[s].label,
              count: counts.get(s) ?? 0,
            })),
          ]}
        />
      </div>

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-zinc-100 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search order no, customer name, phone or email"
            className="lg:flex-1"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex">
            <Select value={payment} onChange={(e) => setPayment(e.target.value as "ALL" | PaymentStatus)} className="lg:w-40" aria-label="Payment status">
              <option value="ALL">All payments</option>
              {(Object.keys(PAYMENT_STATUS) as PaymentStatus[]).map((p) => (
                <option key={p} value={p}>{PAYMENT_STATUS[p].label}</option>
              ))}
            </Select>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" className="lg:w-40" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" className="lg:w-40" />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="No orders found" text="Try another status, search or date range." />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Date</Th>
                  <Th>Customer</Th>
                  <Th className="text-right">Items</Th>
                  <Th className="text-right">Total</Th>
                  <Th>Payment</Th>
                  <Th>Status</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50">
                    <Td>
                      <Link href={`/admin/orders/${o.id}`} className="font-semibold text-zinc-900 hover:underline">
                        {o.orderNumber}
                      </Link>
                    </Td>
                    <Td className="whitespace-nowrap text-zinc-500">{formatDate(o.createdAt, true)}</Td>
                    <Td>
                      <p className="font-medium text-zinc-900">{o.customer.name}</p>
                      <p className="text-xs text-zinc-500">{o.customer.phone}</p>
                    </Td>
                    <Td className="text-right">{itemCount(o)}</Td>
                    <Td className="text-right font-semibold text-zinc-900">{formatPrice(o.total)}</Td>
                    <Td>
                      <p className="text-xs text-zinc-600">{PAYMENT_METHOD[o.paymentMethod]}</p>
                      <Badge tone={PAYMENT_STATUS[o.paymentStatus].tone} className="mt-0.5">
                        {PAYMENT_STATUS[o.paymentStatus].label}
                      </Badge>
                    </Td>
                    <Td>
                      <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                    </Td>
                    <Td className="text-right">
                      <Link href={`/admin/orders/${o.id}`} className="text-xs font-medium text-zinc-600 hover:text-zinc-900">
                        View →
                      </Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="flex justify-between px-4 py-3 text-xs text-zinc-500">
              <span>{filtered.length} orders</span>
              <span>Total value: <strong className="text-zinc-800">{formatPrice(filteredTotal)}</strong></span>
            </div>
          </>
        )}
      </Card>
    </>
  );
}
