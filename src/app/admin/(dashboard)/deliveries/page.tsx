"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, MapPin, Truck } from "lucide-react";
import { updateDeliveryStatus, updateOrderStatus } from "@/commerce/actions";
import { ORDER_STATUS } from "@/commerce/labels";
import { useCommerce } from "@/commerce/store";
import type { Order, OrderStatus } from "@/commerce/types";
import { DeliveryModal, TrackingModal } from "@/admin/components/orders/DeliveryModals";
import { useStaffSession } from "@/admin/session";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SearchInput,
  Select,
  Tabs,
  formatDate,
  useNotify,
} from "@/admin/ui";

type Board = "PACKED" | "SHIPPED" | "OUT_FOR_DELIVERY" | "DELIVERED";

const BOARD_LABEL: Record<Board, string> = {
  PACKED: "Ready to ship",
  SHIPPED: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered (30 days)",
};

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function daysAgoIso(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

export default function DeliveriesPage() {
  const state = useCommerce();
  const { can } = useStaffSession();
  const notify = useNotify();
  const [board, setBoard] = useState<Board>("PACKED");
  const [query, setQuery] = useState("");
  const [partner, setPartner] = useState("ALL");
  const [editing, setEditing] = useState<Order | null>(null);
  const [tracking, setTracking] = useState<Order | null>(null);

  const canShip = can("orders");
  const today = todayKey();

  const groups = useMemo(() => {
    const cutoff = daysAgoIso(30);
    const result: Record<Board, Order[]> = { PACKED: [], SHIPPED: [], OUT_FOR_DELIVERY: [], DELIVERED: [] };
    for (const o of state.orders) {
      if (o.channel !== "ONLINE") continue;
      if (o.status === "DELIVERED") {
        const deliveredAt = [...o.statusHistory].reverse().find((h) => h.status === "DELIVERED")?.at ?? o.createdAt;
        if (deliveredAt >= cutoff) result.DELIVERED.push(o);
      } else if (o.status === "PACKED" || o.status === "SHIPPED" || o.status === "OUT_FOR_DELIVERY") {
        result[o.status].push(o);
      }
    }
    return result;
  }, [state.orders]);

  const partners = useMemo(() => {
    const set = new Set(state.settings.deliveryPartners);
    for (const list of Object.values(groups)) for (const o of list) if (o.delivery?.partner) set.add(o.delivery.partner);
    return [...set];
  }, [groups, state.settings.deliveryPartners]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups[board].filter((o) => {
      if (partner !== "ALL" && o.delivery?.partner !== partner) return false;
      if (!q) return true;
      return [
        o.orderNumber,
        o.customer.name,
        o.customer.phone,
        o.shippingAddress?.city ?? "",
        o.shippingAddress?.pincode ?? "",
        o.delivery?.trackingNumber ?? "",
        o.delivery?.agentName ?? "",
      ].some((v) => v.toLowerCase().includes(q));
    });
  }, [groups, board, partner, query]);

  const move = (order: Order, status: OrderStatus) => {
    const result = status === "SHIPPED" ? updateOrderStatus(order.id, status) : updateDeliveryStatus(order.id, status);
    notify(result, `${order.orderNumber}: ${ORDER_STATUS[status].label.toLowerCase()}`);
  };

  const overdueCount = [...groups.SHIPPED, ...groups.OUT_FOR_DELIVERY].filter(
    (o) => o.delivery?.expectedDate && o.delivery.expectedDate < today,
  ).length;

  return (
    <>
      <PageHeader
        title="Deliveries"
        subtitle="Ship packed orders, assign delivery agents and keep customers updated with tracking."
      />

      {overdueCount > 0 && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {overdueCount} {overdueCount === 1 ? "delivery is" : "deliveries are"} past the expected date.
        </div>
      )}

      <div className="mb-4">
        <Tabs
          value={board}
          onChange={setBoard}
          tabs={(Object.keys(BOARD_LABEL) as Board[]).map((b) => ({ value: b, label: BOARD_LABEL[b], count: groups[b].length }))}
        />
      </div>

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-zinc-100 p-4 sm:flex-row">
          <SearchInput value={query} onChange={setQuery} placeholder="Search order, customer, city, pincode, tracking no or agent" className="sm:flex-1" />
          <Select value={partner} onChange={(e) => setPartner(e.target.value)} className="sm:w-48" aria-label="Delivery partner">
            <option value="ALL">All partners</option>
            {partners.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </Select>
        </div>

        {visible.length === 0 ? (
          <EmptyState title="Nothing here" text={board === "PACKED" ? "No packed orders are waiting to ship." : "No deliveries match these filters."} />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {visible.map((o) => {
              const d = o.delivery;
              const latest = d?.events[0];
              const overdue = o.status !== "DELIVERED" && !!d?.expectedDate && d.expectedDate < today;
              return (
                <li key={o.id} className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/orders/${o.id}`} className="font-semibold text-zinc-900 hover:underline">{o.orderNumber}</Link>
                      <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                      {overdue && <Badge tone="red">Overdue</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-zinc-700">{o.customer.name} · {o.customer.phone}</p>
                    {o.shippingAddress && (
                      <p className="flex items-center gap-1 text-xs text-zinc-500">
                        <MapPin className="h-3 w-3" /> {o.shippingAddress.city} {o.shippingAddress.pincode}
                      </p>
                    )}
                  </div>

                  <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                    <div><p className="text-zinc-500">Partner</p><p className="font-medium text-zinc-800">{d?.partner ?? "—"}</p></div>
                    <div><p className="text-zinc-500">Tracking</p><p className="font-mono text-zinc-800">{d?.trackingNumber ?? "—"}</p></div>
                    <div><p className="text-zinc-500">Agent</p><p className="font-medium text-zinc-800">{d?.agentName || "—"}</p>{d?.agentPhone && <p className="text-zinc-500">{d.agentPhone}</p>}</div>
                    <div><p className="text-zinc-500">Expected</p><p className={overdue ? "font-semibold text-red-600" : "font-medium text-zinc-800"}>{d?.expectedDate ? formatDate(d.expectedDate) : "—"}</p></div>
                    {latest && (
                      <div className="col-span-2 sm:col-span-4 lg:col-span-2 xl:col-span-4">
                        <p className="text-zinc-500">Latest: <span className="text-zinc-800">{latest.title}</span>{latest.location && ` · ${latest.location}`} · {formatDate(latest.at, true)}</p>
                      </div>
                    )}
                  </div>

                  {o.status !== "DELIVERED" && (
                    <div className="flex flex-wrap gap-2 lg:w-60 lg:justify-end">
                      <Button size="sm" variant="secondary" onClick={() => setEditing(o)}>
                        <Truck className="h-3.5 w-3.5" /> {d?.agentName || o.status !== "PACKED" ? "Edit delivery" : "Assign"}
                      </Button>
                      {o.status !== "PACKED" && (
                        <Button size="sm" variant="secondary" onClick={() => setTracking(o)}>Add update</Button>
                      )}
                      {o.status === "PACKED" && canShip && (
                        <Button size="sm" onClick={() => move(o, "SHIPPED")}>Mark shipped</Button>
                      )}
                      {o.status === "SHIPPED" && (
                        <Button size="sm" onClick={() => move(o, "OUT_FOR_DELIVERY")}>Out for delivery</Button>
                      )}
                      {(o.status === "SHIPPED" || o.status === "OUT_FOR_DELIVERY") && (
                        <Button size="sm" variant="accent" onClick={() => move(o, "DELIVERED")}>Delivered</Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <DeliveryModal order={editing} onClose={() => setEditing(null)} />
      <TrackingModal order={tracking} onClose={() => setTracking(null)} />
    </>
  );
}
