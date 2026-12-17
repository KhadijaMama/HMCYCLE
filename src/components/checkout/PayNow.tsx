"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";
import { PAYMENT_METHOD } from "@/commerce/labels";
import { useCommerce } from "@/commerce/store";
import type { Order } from "@/commerce/types";
import { formatPrice } from "@/lib/utils";
import { isGatewayMethod, METHOD_GATEWAY, startPayment, useIntegrationStatus } from "./payments";

/** True when an online-payment order still needs paying. */
export function needsOnlinePayment(order: Order) {
  return (
    order.channel === "ONLINE" &&
    isGatewayMethod(order.paymentMethod) &&
    (order.paymentStatus === "PENDING" || order.paymentStatus === "FAILED") &&
    !["CANCELLED", "RETURNED"].includes(order.status)
  );
}

/** "Pay now" card on the customer's order page. */
export function PayNow({ order, notice }: { order: Order; notice?: "failed" | "cancelled" | null }) {
  const router = useRouter();
  const state = useCommerce();
  const { loading, server } = useIntegrationStatus();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!needsOnlinePayment(order) || !isGatewayMethod(order.paymentMethod)) return null;
  const key = METHOD_GATEWAY[order.paymentMethod];
  const gateway = state.payments.gateways.find((g) => g.key === key);
  const live = Boolean(server?.[key]);
  const available = Boolean(gateway?.enabled) && (live || gateway?.mode === "TEST");

  const pay = () => {
    if (!gateway) return;
    setBusy(true);
    setError("");
    void startPayment(order, gateway, !live, {
      onSuccess: (paid) => {
        setBusy(false);
        router.replace(`/order-success?order=${encodeURIComponent(paid.orderNumber)}&id=${paid.id}`);
      },
      onCancel: () => setBusy(false),
      onError: (message) => {
        setBusy(false);
        setError(message);
      },
    });
  };

  return (
    <section className="rounded-3xl border border-amber-400/30 bg-amber-400/5 p-6">
      {notice && (
        <p className="mb-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">
          {notice === "cancelled" ? "Payment was cancelled." : "Payment did not go through."} Your order is saved. You can pay again below.
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div>
            <p className="font-semibold text-white">
              Payment {order.paymentStatus === "FAILED" ? "failed" : "pending"} · {formatPrice(order.total)}
            </p>
            <p className="mt-1 text-sm text-white/60">
              Pay with {gateway?.displayName || PAYMENT_METHOD[order.paymentMethod]} to confirm this order.
              {!live && gateway?.mode === "TEST" && " (Sample payment: gateway keys are not set yet.)"}
            </p>
          </div>
        </div>
        {available ? (
          <button
            type="button"
            onClick={pay}
            disabled={busy || loading}
            className="rounded-full bg-accent px-7 py-3 text-xs font-bold uppercase tracking-[0.2em] text-black disabled:opacity-60"
          >
            {busy ? "Opening payment…" : "Pay now"}
          </button>
        ) : (
          !loading && <p className="text-sm text-white/55">Online payment is unavailable right now. Please contact us to pay.</p>
        )}
      </div>
      {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
    </section>
  );
}
