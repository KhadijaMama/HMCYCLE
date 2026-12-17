import { env, jsonError } from "@/lib/server/integrations";
import { hmacHex, safeEqual } from "../../_lib/helpers";

/**
 * Razorpay webhook (Dashboard → Webhooks). Verifies the signature.
 * TODO(backend): mark the matching order paid / failed in the database here,
 * so payments are saved even if the customer closes the browser.
 */
export async function POST(request: Request) {
  const secret = env("RAZORPAY_WEBHOOK_SECRET");
  if (!secret) return jsonError("Webhook secret is not set on the server", 503);
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!signature || !safeEqual(hmacHex(secret, raw), signature)) return jsonError("Invalid signature", 400);
  return Response.json({ received: true });
}
