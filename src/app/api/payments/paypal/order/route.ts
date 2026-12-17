import { isConfigured, jsonError, paypalBase, siteUrl } from "@/lib/server/integrations";
import { describeError, minorUnits, notConfigured, paypalToken, readJson } from "../../_lib/helpers";

/** Create a PayPal order and return the link where the customer approves it. */
export async function POST(request: Request) {
  if (!isConfigured("paypal")) return notConfigured("paypal");
  const input = await readJson<Record<string, unknown>>(request);
  // TODO(backend): compute the amount from the order on the server instead of trusting the browser.
  const minor = minorUnits(input?.amount);
  if (minor === null) return jsonError("Enter a valid amount");
  const currency = typeof input?.currency === "string" && /^[A-Z]{3}$/i.test(input.currency) ? input.currency.toUpperCase() : "USD";
  const orderId = typeof input?.orderId === "string" ? input.orderId : "";
  const orderNumber = typeof input?.orderNumber === "string" ? input.orderNumber : "";
  if (!orderId) return jsonError("Order is missing");

  const auth = await paypalToken();
  if (!auth.ok) return jsonError(auth.error, 502);
  const base = siteUrl(request);

  try {
    const res = await fetch(`${paypalBase()}/v2/checkout/orders`, {
      method: "POST",
      headers: { Authorization: `Bearer ${auth.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: orderId,
            description: `HM Cycle order ${orderNumber}`.slice(0, 127),
            amount: { currency_code: currency, value: (minor / 100).toFixed(2) },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              brand_name: "HM Cycle",
              user_action: "PAY_NOW",
              shipping_preference: "NO_SHIPPING",
              return_url: `${base}/checkout/complete?provider=paypal&order=${encodeURIComponent(orderId)}`,
              cancel_url: `${base}/account/orders/${encodeURIComponent(orderId)}?payment=cancelled`,
            },
          },
        },
      }),
      cache: "no-store",
    });
    const body = await res.json().catch(() => null);
    const links: { rel: string; href: string }[] = body?.links ?? [];
    const approve = links.find((l) => l.rel === "payer-action") ?? links.find((l) => l.rel === "approve");
    if (!res.ok || !body?.id || !approve) return jsonError(describeError(body, "PayPal could not start the payment"), 502);
    return Response.json({ ok: true, id: body.id, approveUrl: approve.href });
  } catch {
    return jsonError("Could not reach PayPal", 502);
  }
}
