import { env, isConfigured, jsonError } from "@/lib/server/integrations";
import { describeError, minorUnits, notConfigured, razorpayAuth, readJson } from "../../_lib/helpers";

/** Create a Razorpay order. The browser then opens Razorpay Checkout with it. */
export async function POST(request: Request) {
  if (!isConfigured("razorpay")) return notConfigured("razorpay");
  const input = await readJson<{ amount?: unknown; receipt?: unknown; notes?: unknown }>(request);
  // TODO(backend): compute the amount from the order on the server instead of trusting the browser.
  const paise = minorUnits(input?.amount);
  if (paise === null) return jsonError("Enter a valid amount");
  const receipt = typeof input?.receipt === "string" ? input.receipt.slice(0, 40) : undefined;
  const notes =
    input?.notes && typeof input.notes === "object"
      ? Object.fromEntries(Object.entries(input.notes as Record<string, unknown>).slice(0, 10).map(([k, v]) => [k, String(v).slice(0, 250)]))
      : undefined;

  try {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: razorpayAuth(), "Content-Type": "application/json" },
      body: JSON.stringify({ amount: paise, currency: "INR", receipt, notes }),
      cache: "no-store",
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.id) return jsonError(describeError(body, "Razorpay could not create the order"), 502);
    return Response.json({ ok: true, orderId: body.id, amount: body.amount, currency: body.currency, keyId: env("RAZORPAY_KEY_ID") });
  } catch {
    return jsonError("Could not reach Razorpay", 502);
  }
}
