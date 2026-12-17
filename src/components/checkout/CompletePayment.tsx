"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { getState, useHydrated } from "@/commerce/store";
import type { Order } from "@/commerce/types";
import { completeRedirectPayment, startPayment } from "./payments";

type Phase = { kind: "checking" } | { kind: "done" } | { kind: "error"; message: string };

/** Customers land here after paying on Stripe or PayPal. */
export function CompletePayment() {
  const router = useRouter();
  const params = useSearchParams();
  const hydrated = useHydrated();
  const provider = params.get("provider");
  const orderId = params.get("order") ?? "";
  // Stripe sends session_id; PayPal sends token (its order id).
  const ref = provider === "stripe" ? params.get("session_id") ?? "" : params.get("token") ?? "";
  const [phase, setPhase] = useState<Phase>({ kind: "checking" });
  const [retrying, setRetrying] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!hydrated || started.current) return;
    started.current = true;
    const order = getState().orders.find((o) => o.id === orderId);
    const finish = (next: Phase) => setPhase(next);
    if (!order) return void Promise.resolve().then(() => finish({ kind: "error", message: "We could not find this order in this browser." }));
    const go = (paid: Order) => router.replace(`/order-success?order=${encodeURIComponent(paid.orderNumber)}&id=${paid.id}`);
    if (order.paymentStatus === "PAID") return void Promise.resolve().then(() => go(order));
    if ((provider !== "stripe" && provider !== "paypal") || !ref) {
      return void Promise.resolve().then(() => finish({ kind: "error", message: "Payment details are missing from the link." }));
    }
    completeRedirectPayment(order, provider, ref).then((result) => {
      if (result.ok) {
        finish({ kind: "done" });
        go(result.order);
      } else finish({ kind: "error", message: result.error });
    });
  }, [hydrated, orderId, provider, ref, router]);

  const retry = () => {
    const state = getState();
    const order = state.orders.find((o) => o.id === orderId);
    const gateway = state.payments.gateways.find((g) => g.key === provider);
    if (!order || !gateway) return;
    setRetrying(true);
    void startPayment(order, gateway, false, {
      onSuccess: (paid) => router.replace(`/order-success?order=${encodeURIComponent(paid.orderNumber)}&id=${paid.id}`),
      onCancel: () => setRetrying(false),
      onError: (message) => {
        setRetrying(false);
        setPhase({ kind: "error", message });
      },
    });
  };

  return (
    <div className="mx-auto max-w-xl px-5 pb-24 pt-12 text-center sm:pt-16">
      {phase.kind === "checking" && (
        <>
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-accent" />
          <h1 className="mt-6 text-2xl font-semibold text-white">Confirming your payment…</h1>
          <p className="mt-2 text-sm text-white/55">Please don&apos;t close this page.</p>
        </>
      )}
      {phase.kind === "done" && (
        <>
          <CheckCircle2 className="mx-auto h-10 w-10 text-accent" />
          <h1 className="mt-6 text-2xl font-semibold text-white">Payment received</h1>
          <p className="mt-2 text-sm text-white/55">Taking you to your order…</p>
        </>
      )}
      {phase.kind === "error" && (
        <>
          <XCircle className="mx-auto h-10 w-10 text-red-400" />
          <h1 className="mt-6 text-2xl font-semibold text-white">Payment not completed</h1>
          <p className="mt-3 text-sm text-white/60">{phase.message}</p>
          <p className="mt-1 text-xs text-white/40">If money was taken from your account, it will be confirmed or refunded automatically. Contact us with your order number if you need help.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={retry}
              disabled={retrying}
              className="rounded-full bg-accent px-8 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-black disabled:opacity-60"
            >
              {retrying ? "Opening payment…" : "Try again"}
            </button>
            <Link
              href={orderId ? `/account/orders/${orderId}` : "/account"}
              className="rounded-full border border-white/20 px-8 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-white"
            >
              View order
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
