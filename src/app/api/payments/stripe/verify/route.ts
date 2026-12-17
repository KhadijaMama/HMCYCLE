import { env, isConfigured, jsonError } from "@/lib/server/integrations";
import { describeError, notConfigured } from "../../_lib/helpers";

/** Check whether a Stripe Checkout session has been paid. */
export async function GET(request: Request) {
  if (!isConfigured("stripe")) return notConfigured("stripe");
  const sessionId = new URL(request.url).searchParams.get("session_id") ?? "";
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return jsonError("Payment session is missing");
  try {
    const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}` },
      cache: "no-store",
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body) return jsonError(describeError(body, "Stripe could not find this payment"), 502);
    return Response.json({
      ok: true,
      paid: body.payment_status === "paid",
      paymentIntent: typeof body.payment_intent === "string" ? body.payment_intent : body.payment_intent?.id ?? "",
      amount: (body.amount_total ?? 0) / 100,
      currency: String(body.currency ?? "inr").toUpperCase(),
      orderId: body.metadata?.order_id ?? "",
    });
  } catch {
    return jsonError("Could not reach Stripe", 502);
  }
}
