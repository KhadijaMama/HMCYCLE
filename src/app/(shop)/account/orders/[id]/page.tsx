"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { customerCancelOrder } from "@/commerce/actions";
import { OrderSummary, OrderTracking } from "@/components/account/OrderTracking";
import { inputClass } from "@/components/account/styles";
import { useCustomer } from "@/components/account/useCustomer";
import { PayNow } from "@/components/checkout/PayNow";

export default function CustomerOrderPage() {
  return (
    <Suspense>
      <CustomerOrder />
    </Suspense>
  );
}

function CustomerOrder() {
  const { id } = useParams<{ id: string }>();
  const payment = useSearchParams().get("payment");
  const paymentNotice = payment === "failed" || payment === "cancelled" ? payment : null;
  const { hydrated, customer, state } = useCustomer();
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  if (!hydrated) return <div className="min-h-[60vh] pt-8 sm:pt-12 text-center text-sm text-white/40">Loading…</div>;

  const order = state.orders.find((o) => o.id === id && o.customerId === customer?.id);

  if (!customer || !order) {
    return (
      <div className="mx-auto max-w-md px-5 pb-24 pt-8 sm:pt-12 text-center">
        <h1 className="text-2xl font-semibold text-white">Order not found</h1>
        <p className="mt-3 text-sm text-white/55">
          {customer ? "This order is not on your account." : "Sign in to see this order."}
        </p>
        <Link href="/account" className="mt-6 inline-block rounded-full bg-accent px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] text-black">
          My account
        </Link>
      </div>
    );
  }

  const canCancel = ["PLACED", "CONFIRMED", "PACKED"].includes(order.status);

  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-8 sm:pt-12 lg:px-8">
      <Link href="/account" className="text-xs uppercase tracking-[0.25em] text-white/50 hover:text-accent">
        ← My orders
      </Link>
      <h1 className="mt-4 text-3xl font-semibold text-white">ORDER DETAILS</h1>

      <div className="mt-8 space-y-6">
        <PayNow order={order} notice={paymentNotice} />
        {order.channel === "ONLINE" ? (
          <OrderTracking order={order} />
        ) : (
          <p className="rounded-3xl border border-white/10 bg-surface p-6 text-sm text-white/60">
            Bought in store · {order.orderNumber} · {new Date(order.createdAt).toLocaleDateString("en-IN")}
          </p>
        )}
        <OrderSummary order={order} />

        {canCancel && order.channel === "ONLINE" && (
          <section className="rounded-3xl border border-white/10 bg-surface p-6">
            {!cancelling ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-white/60">Changed your mind? You can cancel until the order ships.</p>
                <button
                  type="button"
                  onClick={() => setCancelling(true)}
                  className="rounded-full border border-red-400/30 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-red-300 hover:bg-red-500/10"
                >
                  Cancel order
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const r = customerCancelOrder(order.id, reason);
                  if (r.ok) setCancelling(false);
                  else setError(r.error);
                }}
                className="space-y-4"
              >
                <p className="text-sm font-medium text-white">Why are you cancelling?</p>
                <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} required>
                  <option value="">Choose a reason</option>
                  <option>Ordered by mistake</option>
                  <option>Found a better price</option>
                  <option>Delivery is taking too long</option>
                  <option>Want a different size or model</option>
                  <option>Other</option>
                </select>
                {error && <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
                <div className="flex gap-3">
                  <button type="submit" className="rounded-full bg-red-500 px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] text-white">
                    Confirm cancel
                  </button>
                  <button type="button" onClick={() => setCancelling(false)} className="rounded-full border border-white/15 px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] text-white/70">
                    Keep order
                  </button>
                </div>
              </form>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
