import { isConfigured, jsonError, paypalBase } from "@/lib/server/integrations";
import { describeError, notConfigured, paypalToken, readJson } from "../../_lib/helpers";

/** Capture an approved PayPal order. Only COMPLETED counts as paid. */
export async function POST(request: Request) {
  if (!isConfigured("paypal")) return notConfigured("paypal");
  const input = await readJson<{ paypalOrderId?: unknown }>(request);
  const id = typeof input?.paypalOrderId === "string" ? input.paypalOrderId : "";
  if (!/^[A-Z0-9-]+$/i.test(id)) return jsonError("PayPal order is missing");

  const auth = await paypalToken();
  if (!auth.ok) return jsonError(auth.error, 502);
  try {
    const res = await fetch(`${paypalBase()}/v2/checkout/orders/${id}/capture`, {
      method: "POST",
      headers: { Authorization: `Bearer ${auth.token}`, "Content-Type": "application/json" },
      cache: "no-store",
    });
    const body = await res.json().catch(() => null);
    const capture = body?.purchase_units?.[0]?.payments?.captures?.[0];
    if (!res.ok || body?.status !== "COMPLETED" || !capture) {
      return jsonError(describeError(body, "PayPal did not complete the payment"), 402);
    }
    return Response.json({
      ok: true,
      status: body.status,
      captureId: capture.id,
      amount: Number(capture.amount?.value ?? 0),
      currency: capture.amount?.currency_code ?? "",
    });
  } catch {
    return jsonError("Could not reach PayPal", 502);
  }
}
