import { ENV_KEYS, env, isConfigured } from "@/lib/server/integrations";

/** Which integrations have their secret keys set on the server. Never returns the keys. */
export async function GET() {
  const status = Object.fromEntries(
    (Object.keys(ENV_KEYS) as (keyof typeof ENV_KEYS)[]).map((key) => [
      key,
      {
        configured: isConfigured(key),
        variables: ENV_KEYS[key].map((name) => ({ name, set: Boolean(env(name)) })),
      },
    ]),
  );
  return Response.json({
    ok: true,
    status,
    extras: {
      RAZORPAY_WEBHOOK_SECRET: Boolean(env("RAZORPAY_WEBHOOK_SECRET")),
      STRIPE_WEBHOOK_SECRET: Boolean(env("STRIPE_WEBHOOK_SECRET")),
      PAYPAL_MODE: env("PAYPAL_MODE") || "sandbox",
      WHATSAPP_BUSINESS_ACCOUNT_ID: Boolean(env("WHATSAPP_BUSINESS_ACCOUNT_ID")),
      WHATSAPP_APP_SECRET: Boolean(env("WHATSAPP_APP_SECRET")),
      WHATSAPP_VERIFY_TOKEN: Boolean(env("WHATSAPP_VERIFY_TOKEN")),
      NEXT_PUBLIC_SITE_URL: env("NEXT_PUBLIC_SITE_URL"),
    },
  });
}
