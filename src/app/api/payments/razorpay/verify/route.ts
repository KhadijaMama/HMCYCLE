import { env, isConfigured, jsonError } from "@/lib/server/integrations";
import { hmacHex, notConfigured, readJson, safeEqual } from "../../_lib/helpers";

/** Check the signature Razorpay Checkout returns after a successful payment. */
export async function POST(request: Request) {
  if (!isConfigured("razorpay")) return notConfigured("razorpay");
  const input = await readJson<Record<string, unknown>>(request);
  const orderId = typeof input?.razorpay_order_id === "string" ? input.razorpay_order_id : "";
  const paymentId = typeof input?.razorpay_payment_id === "string" ? input.razorpay_payment_id : "";
  const signature = typeof input?.razorpay_signature === "string" ? input.razorpay_signature : "";
  if (!orderId || !paymentId || !signature) return jsonError("Payment details are missing");

  const expected = hmacHex(env("RAZORPAY_KEY_SECRET"), `${orderId}|${paymentId}`);
  if (!safeEqual(expected, signature)) return jsonError("Payment could not be verified", 400);
  return Response.json({ ok: true, paymentId, orderId });
}
