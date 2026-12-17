import { env, isConfigured, jsonError, siteUrl } from "@/lib/server/integrations";
import { describeError, minorUnits, notConfigured, readJson } from "../../_lib/helpers";

/** Create a Stripe Checkout session and return its URL. */
export async function POST(request: Request) {
  if (!isConfigured("stripe")) return notConfigured("stripe");
  const input = await readJson<Record<string, unknown>>(request);
  // TODO(backend): compute the amount from the order on the server instead of trusting the browser.
  const minor = minorUnits(input?.amount);
  if (minor === null) return jsonError("Enter a valid amount");
  const currency = typeof input?.currency === "string" && /^[a-z]{3}$/i.test(input.currency) ? input.currency.toLowerCase() : "inr";
  const orderId = typeof input?.orderId === "string" ? input.orderId : "";
  const orderNumber = typeof input?.orderNumber === "string" ? input.orderNumber : "";
  if (!orderId) return jsonError("Order is missing");
  const email = typeof input?.customerEmail === "string" ? input.customerEmail : "";
  const base = siteUrl(request);

  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("line_items[0][price_data][currency]", currency);
  form.set("line_items[0][price_data][unit_amount]", String(minor));
  form.set("line_items[0][price_data][product_data][name]", `HM Cycle order ${orderNumber}`);
  form.set("line_items[0][quantity]", "1");
  if (email) form.set("customer_email", email);
  form.set("success_url", `${base}/checkout/complete?provider=stripe&order=${encodeURIComponent(orderId)}&session_id={CHECKOUT_SESSION_ID}`);
  form.set("cancel_url", `${base}/account/orders/${encodeURIComponent(orderId)}?payment=cancelled`);
  form.set("metadata[order_id]", orderId);
  form.set("metadata[order_number]", orderNumber);

  try {
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      cache: "no-store",
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.url) return jsonError(describeError(body, "Stripe could not start the payment"), 502);
    return Response.json({ ok: true, url: body.url, id: body.id });
  } catch {
    return jsonError("Could not reach Stripe", 502);
  }
}
