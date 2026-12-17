/**
 * Server-only access to integration secrets. Secrets come from environment
 * variables (Vercel → Project → Settings → Environment Variables) and are
 * never sent to the browser.
 */

export const ENV_KEYS = {
  razorpay: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"],
  stripe: ["STRIPE_SECRET_KEY"],
  paypal: ["PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET"],
  whatsapp: ["WHATSAPP_ACCESS_TOKEN", "WHATSAPP_PHONE_NUMBER_ID"],
} as const;

export type IntegrationKey = keyof typeof ENV_KEYS;

export function env(name: string) {
  const value = process.env[name];
  return value && value.trim() ? value.trim() : "";
}

export function isConfigured(key: IntegrationKey) {
  return ENV_KEYS[key].every((name) => Boolean(env(name)));
}

/** PayPal sandbox unless PAYPAL_MODE=live. */
export function paypalBase() {
  return env("PAYPAL_MODE").toLowerCase() === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
}

export function whatsappApiVersion() {
  return env("WHATSAPP_API_VERSION") || "v23.0";
}

/** Public site URL for gateway return links. */
export function siteUrl(request: Request) {
  const configured = env("NEXT_PUBLIC_SITE_URL");
  if (configured) return configured.replace(/\/$/, "");
  return new URL(request.url).origin;
}

export function jsonError(message: string, status = 400) {
  return Response.json({ ok: false, error: message }, { status });
}
