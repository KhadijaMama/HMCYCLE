"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { findOrderForTracking } from "@/commerce/actions";
import { useCommerce, useHydrated } from "@/commerce/store";
import { OrderSummary, OrderTracking } from "@/components/account/OrderTracking";
import { inputClass } from "@/components/account/styles";

export default function TrackOrderPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-8 sm:pt-12 lg:px-8">
      <p className="text-xs uppercase tracking-[0.35em] text-accent">Delivery</p>
      <h1 className="mt-3 text-4xl font-semibold text-white">TRACK YOUR ORDER</h1>
      <p className="mt-3 text-sm text-white/55">
        Enter your order number and the phone number or email you used at checkout.
      </p>
      <Suspense>
        <Tracker />
      </Suspense>
    </div>
  );
}

function Tracker() {
  const params = useSearchParams();
  const state = useCommerce();
  const hydrated = useHydrated();
  const [orderNumber, setOrderNumber] = useState(params.get("order") ?? "");
  const [contact, setContact] = useState("");
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState<string | null>(null);

  // Read the order from live state so admin updates show up straight away.
  const order = hydrated && orderId ? state.orders.find((o) => o.id === orderId) : undefined;

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const r = findOrderForTracking(orderNumber, contact);
          if (r.ok) {
            setOrderId(r.data.id);
            setError("");
          } else {
            setOrderId(null);
            setError(r.error);
          }
        }}
        className="mt-8 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
      >
        <input required placeholder="Order number, e.g. ORD-01041" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} className={inputClass} />
        <input required placeholder="Phone or email" value={contact} onChange={(e) => setContact(e.target.value)} className={inputClass} />
        <button type="submit" className="rounded-full bg-accent px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] text-black">
          Track
        </button>
      </form>
      {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      {order && (
        <div className="mt-10 space-y-6">
          <OrderTracking order={order} />
          <OrderSummary order={order} />
        </div>
      )}
    </>
  );
}
