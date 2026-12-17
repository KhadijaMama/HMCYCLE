import { env, jsonError } from "@/lib/server/integrations";
import { hmacHex, safeEqual } from "../../_lib/helpers";

const TOLERANCE_SECONDS = 300;

/**
 * Stripe webhook (Dashboard → Developers → Webhooks). Verifies the signature.
 * TODO(backend): on checkout.session.completed, mark the order paid in the database.
 */
export async function POST(request: Request) {
  const secret = env("STRIPE_WEBHOOK_SECRET");
  if (!secret) return jsonError("Webhook secret is not set on the server", 503);
  const raw = await request.text();
  const header = request.headers.get("stripe-signature") ?? "";
  const parts = header.split(",").map((p) => p.split("="));
  const t = parts.find(([k]) => k === "t")?.[1] ?? "";
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v ?? "");
  if (!t || signatures.length === 0) return jsonError("Invalid signature", 400);
  if (Math.abs(Date.now() / 1000 - Number(t)) > TOLERANCE_SECONDS) return jsonError("Signature is too old", 400);
  const expected = hmacHex(secret, `${t}.${raw}`);
  if (!signatures.some((s) => safeEqual(expected, s))) return jsonError("Invalid signature", 400);
  return Response.json({ received: true });
}
