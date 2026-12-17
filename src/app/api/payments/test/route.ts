import { env, isConfigured, jsonError, paypalBase } from "@/lib/server/integrations";
import { describeError, GATEWAY_NAME, notConfigured, paypalToken, razorpayAuth, readJson } from "../_lib/helpers";

/** Check that the server keys for a gateway work, using a harmless read-only call. */
export async function POST(request: Request) {
  const input = await readJson<{ gateway?: unknown }>(request);
  const gateway = input?.gateway;
  if (gateway !== "razorpay" && gateway !== "stripe" && gateway !== "paypal") return jsonError("Unknown gateway");
  if (!isConfigured(gateway)) return notConfigured(gateway);

  try {
    if (gateway === "razorpay") {
      const res = await fetch("https://api.razorpay.com/v1/orders?count=1", { headers: { Authorization: razorpayAuth() }, cache: "no-store" });
      const body = await res.json().catch(() => null);
      if (!res.ok) return jsonError(describeError(body, "Razorpay rejected the keys"), 502);
      const mode = env("RAZORPAY_KEY_ID").startsWith("rzp_live_") ? "live" : "test";
      return Response.json({ ok: true, message: `Connected to Razorpay (${mode} keys)` });
    }
    if (gateway === "stripe") {
      const res = await fetch("https://api.stripe.com/v1/balance", {
        headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}` },
        cache: "no-store",
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) return jsonError(describeError(body, "Stripe rejected the key"), 502);
      const mode = body?.livemode ? "live" : "test";
      return Response.json({ ok: true, message: `Connected to Stripe (${mode} mode)` });
    }
    const auth = await paypalToken();
    if (!auth.ok) return jsonError(auth.error, 502);
    const mode = paypalBase().includes("sandbox") ? "sandbox" : "live";
    return Response.json({ ok: true, message: `Connected to PayPal (${mode})` });
  } catch {
    return jsonError(`Could not reach ${GATEWAY_NAME[gateway]}`, 502);
  }
}
