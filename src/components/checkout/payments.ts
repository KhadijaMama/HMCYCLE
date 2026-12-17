"use client";

/**
 * Online payments in the browser: which payment options a customer sees,
 * and how each gateway's payment is started. Secret keys stay on the
 * server; these helpers only call our own /api/payments routes.
 */
import { useEffect, useState } from "react";
import { attachPaymentAttempt, markPaymentFailed, recordOnlinePayment } from "@/commerce/actions";
import type { CommerceState, Order, PaymentGateway, PaymentGatewayKey } from "@/commerce/types";

export type GatewayMethod = "RAZORPAY" | "STRIPE" | "PAYPAL";
export type CheckoutMethod = "COD" | GatewayMethod;

export const GATEWAY_METHOD: Record<PaymentGatewayKey, GatewayMethod> = {
  razorpay: "RAZORPAY",
  stripe: "STRIPE",
  paypal: "PAYPAL",
};

export const METHOD_GATEWAY: Record<GatewayMethod, PaymentGatewayKey> = {
  RAZORPAY: "razorpay",
  STRIPE: "stripe",
  PAYPAL: "paypal",
};

export const GATEWAY_BADGES: Record<PaymentGatewayKey, string> = {
  razorpay: "UPI · Cards · Netbanking · Wallets",
  stripe: "Visa · Mastercard · RuPay · Amex",
  paypal: "PayPal balance · International cards",
};

export function isGatewayMethod(method: string): method is GatewayMethod {
  return method === "RAZORPAY" || method === "STRIPE" || method === "PAYPAL";
}

/* ------------------------------------------------------------------ */
/* Server status                                                       */
/* ------------------------------------------------------------------ */

export type ServerStatus = Record<PaymentGatewayKey, boolean>;

type StatusResponse = {
  ok: boolean;
  status: Record<string, { configured: boolean; variables: { name: string; set: boolean }[] }>;
  extras: Record<string, string | boolean>;
};

let statusPromise: Promise<StatusResponse | null> | null = null;

/** Fetch /api/integrations/status once per page load. */
export function fetchIntegrationStatus(force = false) {
  if (!statusPromise || force) {
    statusPromise = fetch("/api/integrations/status", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<StatusResponse>) : null))
      .catch(() => null);
  }
  return statusPromise;
}

/** Which gateways have keys on the server. null while loading. */
export function useIntegrationStatus() {
  const [data, setData] = useState<StatusResponse | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    fetchIntegrationStatus().then((d) => {
      if (alive) setData(d);
    });
    return () => {
      alive = false;
    };
  }, []);
  const server: ServerStatus | null =
    data === undefined
      ? null
      : {
          razorpay: Boolean(data?.status.razorpay?.configured),
          stripe: Boolean(data?.status.stripe?.configured),
          paypal: Boolean(data?.status.paypal?.configured),
        };
  return { loading: data === undefined, server, raw: data ?? null };
}

/* ------------------------------------------------------------------ */
/* Options shown at checkout                                           */
/* ------------------------------------------------------------------ */

export type PaymentOption = {
  method: CheckoutMethod;
  label: string;
  description: string;
  badge: string;
  gateway: PaymentGateway | null;
  /** No server keys yet (test mode): the payment is simulated so the demo works. */
  simulated: boolean;
};

export function availablePaymentOptions(state: CommerceState, total: number, server: ServerStatus | null): PaymentOption[] {
  const options: PaymentOption[] = [];
  const p = state.payments;
  if (p.codEnabled && (p.codMaxAmount === 0 || total <= p.codMaxAmount)) {
    options.push({
      method: "COD",
      label: "Cash on Delivery",
      description: "Pay in cash or UPI when your order arrives",
      badge: "Cash · UPI at the door",
      gateway: null,
      simulated: false,
    });
  }
  const gateways = [...p.gateways].filter((g) => g.enabled).sort((a, b) => a.sortOrder - b.sortOrder);
  for (const g of gateways) {
    const live = Boolean(server?.[g.key]);
    if (!live && g.mode === "LIVE") continue; // a live gateway without keys would fail, so hide it
    options.push({
      method: GATEWAY_METHOD[g.key],
      label: g.displayName,
      description: g.description,
      badge: GATEWAY_BADGES[g.key],
      gateway: g,
      simulated: !live,
    });
  }
  return options;
}

/** COD is not offered above this total (0 = no limit). */
export function codLimitNote(state: CommerceState, total: number) {
  const p = state.payments;
  return p.codEnabled && p.codMaxAmount > 0 && total > p.codMaxAmount ? p.codMaxAmount : 0;
}

/* ------------------------------------------------------------------ */
/* Starting a payment                                                  */
/* ------------------------------------------------------------------ */

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; on: (event: string, cb: (r: { error?: { description?: string } }) => void) => void };
type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let razorpayScript: Promise<boolean> | null = null;

function loadRazorpay() {
  if (typeof window !== "undefined" && window.Razorpay) return Promise.resolve(true);
  if (!razorpayScript) {
    razorpayScript = new Promise<boolean>((resolve) => {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.async = true;
      s.onload = () => resolve(true);
      s.onerror = () => {
        razorpayScript = null;
        resolve(false);
      };
      document.body.appendChild(s);
    });
  }
  return razorpayScript;
}

async function post<T>(url: string, body: unknown): Promise<T & { ok: boolean; error?: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await res.json()) as T & { ok: boolean; error?: string };
  } catch {
    return { ok: false, error: "Network error. Please check your connection and try again." } as T & { ok: boolean; error?: string };
  }
}

export type PaymentCallbacks = {
  /** Payment confirmed and saved on the order. */
  onSuccess: (order: Order) => void;
  /** Customer closed the payment window. */
  onCancel: () => void;
  onError: (message: string) => void;
};

/** Amount to charge in the gateway's currency (PayPal may be USD). */
export function gatewayAmount(order: Order, gateway: PaymentGateway) {
  if (gateway.currency === "INR" || gateway.inrPerUnit <= 0) return order.total;
  return Math.round((order.total / gateway.inrPerUnit) * 100) / 100;
}

/**
 * Start paying for an order. Razorpay opens a popup on this page; Stripe
 * and PayPal send the customer to their site and back to /checkout/complete.
 */
export async function startPayment(order: Order, gateway: PaymentGateway, simulated: boolean, cb: PaymentCallbacks) {
  const currency = gateway.currency || "INR";
  const amount = gatewayAmount(order, gateway);

  if (simulated) {
    // Sample mode: no server keys yet, so pretend the payment went through.
    await new Promise((r) => setTimeout(r, 900));
    const id = `sample_${Date.now()}`;
    const result = recordOnlinePayment(order.id, {
      provider: gateway.key,
      providerOrderId: id,
      providerPaymentId: id,
      amount,
      currency,
    });
    return result.ok ? cb.onSuccess(result.data) : cb.onError(result.error);
  }

  if (gateway.key === "razorpay") {
    const loaded = await loadRazorpay();
    if (!loaded || !window.Razorpay) return cb.onError("Could not load Razorpay. Please try again.");
    const created = await post<{ orderId: string; amount: number; currency: string; keyId: string }>("/api/payments/razorpay/order", {
      amount: order.total,
      receipt: order.orderNumber,
      notes: { order_id: order.id, order_number: order.orderNumber },
    });
    if (!created.ok) return cb.onError(created.error || "Could not start the payment");
    attachPaymentAttempt(order.id, { provider: "razorpay", providerOrderId: created.orderId, amount: order.total, currency: "INR" });

    const rzp = new window.Razorpay({
      key: created.keyId,
      amount: created.amount,
      currency: created.currency,
      order_id: created.orderId,
      name: "HM Cycle",
      description: `Order ${order.orderNumber}`,
      prefill: { name: order.customer.name, email: order.customer.email, contact: order.customer.phone },
      notes: { order_number: order.orderNumber },
      theme: { color: "#c8ff00" },
      handler: async (response: RazorpayResponse) => {
        const verified = await post<{ paymentId: string }>("/api/payments/razorpay/verify", response);
        if (!verified.ok) {
          markPaymentFailed(order.id, verified.error || "verification failed");
          return cb.onError(verified.error || "Payment could not be verified");
        }
        const result = recordOnlinePayment(order.id, {
          provider: "razorpay",
          providerOrderId: response.razorpay_order_id,
          providerPaymentId: response.razorpay_payment_id,
          amount: order.total,
          currency: "INR",
        });
        if (result.ok) cb.onSuccess(result.data);
        else cb.onError(result.error);
      },
      modal: { ondismiss: () => cb.onCancel() },
    });
    rzp.on("payment.failed", (r) => {
      markPaymentFailed(order.id, r.error?.description || "payment failed");
    });
    rzp.open();
    return;
  }

  if (gateway.key === "stripe") {
    const created = await post<{ url: string; id: string }>("/api/payments/stripe/session", {
      amount,
      currency,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerEmail: order.customer.email,
    });
    if (!created.ok) return cb.onError(created.error || "Could not start the payment");
    attachPaymentAttempt(order.id, { provider: "stripe", providerOrderId: created.id, amount, currency });
    window.location.assign(created.url);
    return;
  }

  const created = await post<{ id: string; approveUrl: string }>("/api/payments/paypal/order", {
    amount,
    currency,
    orderId: order.id,
    orderNumber: order.orderNumber,
  });
  if (!created.ok) return cb.onError(created.error || "Could not start the payment");
  attachPaymentAttempt(order.id, { provider: "paypal", providerOrderId: created.id, amount, currency });
  window.location.assign(created.approveUrl);
}

/** Finish a Stripe or PayPal payment after the customer comes back. */
export async function completeRedirectPayment(
  order: Order,
  provider: "stripe" | "paypal",
  ref: string,
): Promise<{ ok: true; order: Order } | { ok: false; error: string }> {
  if (provider === "stripe") {
    try {
      const res = await fetch(`/api/payments/stripe/verify?session_id=${encodeURIComponent(ref)}`, { cache: "no-store" });
      const body = (await res.json()) as { ok: boolean; paid?: boolean; paymentIntent?: string; amount?: number; currency?: string; error?: string };
      if (!body.ok) return { ok: false, error: body.error || "Could not check the payment" };
      if (!body.paid) return { ok: false, error: "The payment was not completed" };
      const result = recordOnlinePayment(order.id, {
        provider: "stripe",
        providerOrderId: ref,
        providerPaymentId: body.paymentIntent || ref,
        amount: body.amount ?? order.total,
        currency: body.currency ?? "INR",
      });
      return result.ok ? { ok: true, order: result.data } : { ok: false, error: result.error };
    } catch {
      return { ok: false, error: "Network error. Please refresh this page." };
    }
  }

  const captured = await post<{ captureId: string; amount: number; currency: string }>("/api/payments/paypal/capture", {
    paypalOrderId: ref,
  });
  if (!captured.ok) {
    markPaymentFailed(order.id, captured.error || "PayPal capture failed");
    return { ok: false, error: captured.error || "PayPal did not complete the payment" };
  }
  const result = recordOnlinePayment(order.id, {
    provider: "paypal",
    providerOrderId: ref,
    providerPaymentId: captured.captureId,
    amount: captured.amount,
    currency: captured.currency,
  });
  return result.ok ? { ok: true, order: result.data } : { ok: false, error: result.error };
}
