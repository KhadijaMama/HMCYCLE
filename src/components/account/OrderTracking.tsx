"use client";

import Link from "next/link";
import { Check, MapPin, Package, Phone, Truck } from "lucide-react";
import { ORDER_PROGRESS, ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from "@/commerce/labels";
import type { Order } from "@/commerce/types";
import { cn, formatPrice } from "@/lib/utils";

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function StatusPill({ order }: { order: Order }) {
  const bad = order.status === "CANCELLED" || order.status === "RETURNED";
  const done = order.status === "DELIVERED";
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em]",
        bad ? "border-red-400/30 text-red-300" : done ? "border-accent/40 bg-accent-dim text-accent" : "border-white/20 text-white/80",
      )}
    >
      {ORDER_STATUS[order.status].label}
    </span>
  );
}

/** Progress steps, courier details and the tracking log for one order. */
export function OrderTracking({ order }: { order: Order }) {
  const stopped = order.status === "CANCELLED" || order.status === "RETURNED";
  const reached = new Set(order.statusHistory.map((h) => h.status));
  const currentIndex = ORDER_PROGRESS.indexOf(order.status);
  const delivery = order.delivery;
  const timeFor = (status: string) =>
    order.statusHistory.find((h) => h.status === status)?.at;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-white/40">Order</p>
            <p className="mt-1 text-xl font-semibold text-white">{order.orderNumber}</p>
            <p className="mt-1 text-xs text-white/50">Placed {formatDateTime(order.createdAt)}</p>
          </div>
          <StatusPill order={order} />
        </div>

        {stopped ? (
          <p className="mt-6 rounded-2xl border border-red-400/20 bg-red-500/5 p-4 text-sm text-red-200">
            This order was {order.status === "CANCELLED" ? "cancelled" : "returned"}
            {order.statusHistory.at(-1)?.note ? `: ${order.statusHistory.at(-1)?.note}` : "."}
            {order.paymentStatus === "REFUNDED" && " Your payment has been refunded."}
          </p>
        ) : (
          <ol className="mt-8 grid grid-cols-6 gap-1">
            {ORDER_PROGRESS.map((status, i) => {
              const done = reached.has(status) || i <= currentIndex;
              const at = timeFor(status);
              return (
                <li key={status} className="flex flex-col items-center text-center">
                  <div className="flex w-full items-center">
                    <span className={cn("h-0.5 flex-1", i === 0 ? "opacity-0" : done ? "bg-accent" : "bg-white/10")} />
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold",
                        done ? "border-accent bg-accent text-black" : "border-white/20 text-white/40",
                      )}
                    >
                      {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                    </span>
                    <span className={cn("h-0.5 flex-1", i === ORDER_PROGRESS.length - 1 ? "opacity-0" : i < currentIndex ? "bg-accent" : "bg-white/10")} />
                  </div>
                  <p className={cn("mt-2 text-[10px] font-semibold uppercase leading-tight tracking-wider sm:text-[11px]", done ? "text-white" : "text-white/35")}>
                    {ORDER_STATUS[status].label}
                  </p>
                  {at && <p className="mt-0.5 hidden text-[10px] text-white/40 sm:block">{formatDateTime(at)}</p>}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {delivery && !stopped && (
        <section className="grid gap-4 rounded-3xl border border-white/10 bg-surface p-6 sm:grid-cols-3">
          <div className="flex gap-3">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-white/40">Courier</p>
              <p className="mt-1 text-sm font-medium text-white">{delivery.partner}</p>
              <p className="text-xs text-white/50">Tracking no. {delivery.trackingNumber}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Package className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-white/40">Expected delivery</p>
              <p className="mt-1 text-sm font-medium text-white">
                {order.status === "DELIVERED"
                  ? `Delivered ${formatDateTime(timeFor("DELIVERED") ?? order.createdAt)}`
                  : delivery.expectedDate
                    ? new Date(delivery.expectedDate).toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" })
                    : "We'll update this once shipped"}
              </p>
            </div>
          </div>
          {delivery.agentName && (
            <div className="flex gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-white/40">Delivery partner</p>
                <p className="mt-1 text-sm font-medium text-white">{delivery.agentName}</p>
                {delivery.agentPhone && (
                  <a href={`tel:${delivery.agentPhone}`} className="text-xs text-accent hover:underline">
                    {delivery.agentPhone}
                  </a>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {delivery && delivery.events.length > 0 && (
        <section className="rounded-3xl border border-white/10 bg-surface p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-white/60">Tracking history</h2>
          <ol className="mt-5 space-y-0">
            {delivery.events.map((event, i) => (
              <li key={event.id} className="relative flex gap-4 pb-6 last:pb-0">
                {i < delivery.events.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-white/10" />}
                <span className={cn("mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full", i === 0 ? "bg-accent shadow-[0_0_12px] shadow-accent-glow" : "bg-white/25")} />
                <div className="min-w-0">
                  <p className={cn("text-sm font-medium", i === 0 ? "text-white" : "text-white/70")}>{event.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-white/45">
                    <span>{formatDateTime(event.at)}</span>
                    {event.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {event.location}
                      </span>
                    )}
                  </p>
                  {event.note && <p className="mt-1 text-xs text-white/55">{event.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

/** Items, totals, address and payment for one order. */
export function OrderSummary({ order }: { order: Order }) {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-surface p-6">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-white/60">Items</h2>
        <ul className="mt-4 divide-y divide-white/5">
          {order.items.map((item) => (
            <li key={item.productId} className="flex items-center gap-4 py-3">
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
              ) : (
                <div className="h-14 w-14 shrink-0 rounded-xl bg-white/5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium text-white">{item.name}</p>
                <p className="text-xs text-white/45">Qty {item.qty} × {formatPrice(item.price)}</p>
              </div>
              <p className="shrink-0 text-sm font-semibold text-white">{formatPrice(item.price * item.qty)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-white/10 pt-4 text-sm text-white/60">
          <div className="flex justify-between"><dt>Subtotal</dt><dd className="text-white">{formatPrice(order.subtotal)}</dd></div>
          {order.discount > 0 && (
            <div className="flex justify-between"><dt>Discount {order.couponCode && `(${order.couponCode})`}</dt><dd className="text-accent">−{formatPrice(order.discount)}</dd></div>
          )}
          <div className="flex justify-between"><dt>Shipping</dt><dd className="text-white">{order.shipping === 0 ? "Free" : formatPrice(order.shipping)}</dd></div>
          <div className="flex justify-between border-t border-white/10 pt-2 text-base font-semibold text-white"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
          <p className="text-right text-[11px] text-white/35">Includes GST of {formatPrice(order.tax)}</p>
        </dl>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {order.shippingAddress && (
          <div className="rounded-3xl border border-white/10 bg-surface p-6 text-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-white/40">Delivery address</p>
            <p className="mt-2 font-medium text-white">{order.shippingAddress.name}</p>
            <p className="mt-1 text-white/60">
              {order.shippingAddress.line1}, {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}
            </p>
            <p className="mt-1 text-white/60">{order.shippingAddress.phone}</p>
          </div>
        )}
        <div className="rounded-3xl border border-white/10 bg-surface p-6 text-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-white/40">Payment</p>
          <p className="mt-2 font-medium text-white">{PAYMENT_METHOD[order.paymentMethod]}</p>
          <p className="mt-1 text-white/60">{PAYMENT_STATUS[order.paymentStatus].label}</p>
        </div>
      </section>
    </div>
  );
}

export function OrderCard({ order, href }: { order: Order; href: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-surface p-5 transition hover:border-accent/40 sm:flex-row sm:items-center"
    >
      <div className="flex -space-x-3">
        {order.items.slice(0, 3).map((item) =>
          item.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={item.productId} src={item.image} alt="" className="h-14 w-14 rounded-xl border-2 border-surface object-cover" />
          ) : (
            <div key={item.productId} className="h-14 w-14 rounded-xl border-2 border-surface bg-white/5" />
          ),
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-white">{order.orderNumber}</p>
          <StatusPill order={order} />
          {order.channel === "SHOP" && <span className="text-[10px] uppercase tracking-[0.2em] text-white/40">In-store</span>}
        </div>
        <p className="mt-1 line-clamp-1 text-sm text-white/60">{order.items.map((i) => i.name).join(", ")}</p>
        <p className="mt-1 text-xs text-white/40">{formatDateTime(order.createdAt)}</p>
      </div>
      <p className="text-lg font-semibold text-white">{formatPrice(order.total)}</p>
    </Link>
  );
}
