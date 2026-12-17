/** Shared helpers for the payment routes (server only). */
import { createHmac, timingSafeEqual } from "node:crypto";
import { env, jsonError, paypalBase } from "@/lib/server/integrations";

export const GATEWAY_NAME = { razorpay: "Razorpay", stripe: "Stripe", paypal: "PayPal" } as const;

/** Largest order a route accepts in sample mode (₹10,00,000). */
export const MAX_AMOUNT_INR = 1_000_000;

export function notConfigured(gateway: keyof typeof GATEWAY_NAME) {
  return Response.json(
    { ok: false, notConfigured: true, error: `${GATEWAY_NAME[gateway]} keys are not set on the server` },
    { status: 503 },
  );
}

export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Check an amount from the browser: positive, at most ₹10,00,000 (or the
 * same number of units of another currency), and a whole number of
 * paise/cents. Returns the amount in the smallest unit.
 */
export function minorUnits(amount: unknown): number | null {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT_INR) return null;
  const minor = Math.round(amount * 100);
  if (Math.abs(minor - amount * 100) > 0.001) return null;
  return minor;
}

export function hmacHex(secret: string, payload: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

/** Constant-time comparison of two hex/text signatures. */
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function gatewayError(message: string, status = 502) {
  return jsonError(message, status);
}

/** Best-effort error text from a gateway response body. */
export function describeError(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const b = body as Record<string, unknown>;
    const err = b.error as Record<string, unknown> | string | undefined;
    if (typeof err === "string") return (b.error_description as string) || err;
    if (err && typeof err.description === "string") return err.description;
    if (err && typeof err.message === "string") return err.message;
    if (typeof b.message === "string") return b.message;
  }
  return fallback;
}

export function razorpayAuth() {
  return `Basic ${Buffer.from(`${env("RAZORPAY_KEY_ID")}:${env("RAZORPAY_KEY_SECRET")}`).toString("base64")}`;
}

export async function paypalToken(): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const basic = Buffer.from(`${env("PAYPAL_CLIENT_ID")}:${env("PAYPAL_CLIENT_SECRET")}`).toString("base64");
  try {
    const res = await fetch(`${paypalBase()}/v1/oauth2/token`, {
      method: "POST",
      headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
      cache: "no-store",
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.access_token) return { ok: false, error: describeError(body, "PayPal did not accept the client ID and secret") };
    return { ok: true, token: body.access_token as string };
  } catch {
    return { ok: false, error: "Could not reach PayPal" };
  }
}
