"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, PlugZap } from "lucide-react";
import type { PaymentGateway, PaymentGatewayKey } from "@/commerce/types";
import { Badge, Button, Card, Checkbox, Field, Input, Select, Textarea, numberInput } from "@/admin/ui";

export type EnvStatus = { configured: boolean; variables: { name: string; set: boolean }[] } | null;

const INFO: Record<
  PaymentGatewayKey,
  {
    name: string;
    dashboard: string;
    steps: string[];
    optional: { name: string; hint: string }[];
    webhook?: { events: string; where: string };
    publicKeyLabel: string;
    note?: string;
  }
> = {
  razorpay: {
    name: "Razorpay",
    dashboard: "https://dashboard.razorpay.com/app/keys",
    steps: [
      "Sign in to the Razorpay Dashboard.",
      "Switch Test mode on (for testing) or off (for real payments).",
      "Go to Account & Settings → API Keys → Generate Key.",
      "Copy the Key ID (rzp_test_… or rzp_live_…) and the Key Secret.",
    ],
    optional: [{ name: "RAZORPAY_WEBHOOK_SECRET", hint: "Any strong text you also enter in Razorpay's webhook settings" }],
    webhook: { events: "payment.captured, payment.failed, order.paid", where: "Dashboard → Account & Settings → Webhooks → Add New Webhook" },
    publicKeyLabel: "Key ID (public)",
  },
  stripe: {
    name: "Stripe",
    dashboard: "https://dashboard.stripe.com/apikeys",
    steps: [
      "Sign in to the Stripe Dashboard.",
      "Use the Test mode switch for testing keys.",
      "Go to Developers → API keys.",
      "Copy the Secret key (sk_test_… or sk_live_…). The publishable key is optional.",
    ],
    optional: [{ name: "STRIPE_WEBHOOK_SECRET", hint: "Signing secret (whsec_…) shown after you add the webhook" }],
    webhook: { events: "checkout.session.completed", where: "Developers → Webhooks → Add endpoint" },
    publicKeyLabel: "Publishable key (optional)",
    note: "Indian Stripe accounts need export / international payments approval for some cards.",
  },
  paypal: {
    name: "PayPal",
    dashboard: "https://developer.paypal.com/dashboard/applications",
    steps: [
      "Sign in to developer.paypal.com with your PayPal Business account.",
      "Open Apps & Credentials. Use the Sandbox tab for testing or Live for real payments.",
      "Create an app (or open the default one).",
      "Copy the Client ID and Secret. Set PAYPAL_MODE to sandbox or live to match.",
    ],
    optional: [{ name: "PAYPAL_MODE", hint: "sandbox (default) or live" }],
    publicKeyLabel: "Client ID (public)",
    note: "PayPal does not accept rupees for most accounts, so keep the currency as USD and set the rupee rate.",
  },
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
      aria-label={`Copy ${text}`}
      title="Copy"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

export function GatewayCard({
  gateway,
  onChange,
  env,
  extras,
  origin,
}: {
  gateway: PaymentGateway;
  onChange: (next: PaymentGateway) => void;
  env: EnvStatus;
  extras: Record<string, string | boolean> | null;
  origin: string;
}) {
  const info = INFO[gateway.key];
  const set = <K extends keyof PaymentGateway>(key: K, value: PaymentGateway[K]) => onChange({ ...gateway, [key]: value });
  const [test, setTest] = useState<{ state: "idle" | "busy" | "ok" | "error"; message: string }>({ state: "idle", message: "" });
  const configured = Boolean(env?.configured);
  const webhookUrl = `${origin}/api/payments/${gateway.key}/webhook`;

  const runTest = async () => {
    setTest({ state: "busy", message: "" });
    try {
      const res = await fetch("/api/payments/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gateway: gateway.key }),
      });
      const body = (await res.json()) as { ok: boolean; message?: string; error?: string };
      setTest(body.ok ? { state: "ok", message: body.message ?? "Connected" } : { state: "error", message: body.error ?? "Test failed" });
    } catch {
      setTest({ state: "error", message: "Could not reach the server" });
    }
  };

  let status: { tone: "green" | "amber" | "red" | "gray"; label: string };
  if (!gateway.enabled) status = { tone: "gray", label: "Off" };
  else if (configured) status = { tone: "green", label: gateway.mode === "LIVE" ? "Live" : "Test" };
  else if (gateway.mode === "TEST") status = { tone: "amber", label: "Sample payments" };
  else status = { tone: "red", label: "Hidden: keys missing" };

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          {info.name} <Badge tone={status.tone}>{status.label}</Badge>
        </span>
      }
      actions={<Checkbox checked={gateway.enabled} onChange={(v) => set("enabled", v)} label="Show at checkout" />}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mode">
              <Select value={gateway.mode} onChange={(e) => set("mode", e.target.value as PaymentGateway["mode"])}>
                <option value="TEST">Test</option>
                <option value="LIVE">Live</option>
              </Select>
            </Field>
            <Field label="Order at checkout" hint="Lower shows first">
              <Input type="number" min={0} value={gateway.sortOrder} onChange={(e) => set("sortOrder", numberInput(e.target.value))} />
            </Field>
          </div>
          <Field label="Name shown to customers">
            <Input value={gateway.displayName} onChange={(e) => set("displayName", e.target.value)} />
          </Field>
          <Field label="Short description">
            <Textarea rows={2} value={gateway.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Currency" hint={gateway.key === "razorpay" ? "Razorpay charges in INR" : "3-letter code, e.g. INR, USD"}>
              <Input
                value={gateway.currency}
                maxLength={3}
                disabled={gateway.key === "razorpay"}
                onChange={(e) => set("currency", e.target.value.toUpperCase())}
              />
            </Field>
            {gateway.currency !== "INR" && (
              <Field label={`₹ per 1 ${gateway.currency || "unit"}`} hint="Used to convert the order total">
                <Input type="number" min={1} step="0.01" value={gateway.inrPerUnit} onChange={(e) => set("inrPerUnit", numberInput(e.target.value))} />
              </Field>
            )}
          </div>
          <Field label={info.publicKeyLabel} hint="For your reference only. The server uses the keys in its environment variables.">
            <Input value={gateway.publicKey} onChange={(e) => set("publicKey", e.target.value.trim())} placeholder="Optional" />
          </Field>
          {info.note && <p className="rounded-lg bg-zinc-50 p-3 text-xs text-zinc-600">{info.note}</p>}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-zinc-200 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-zinc-900">Server keys</p>
              {env ? (
                <Badge tone={configured ? "green" : "red"}>{configured ? "All set" : "Missing"}</Badge>
              ) : (
                <span className="text-xs text-zinc-400">Checking…</span>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-500">Secret keys are never saved in this panel or the browser.</p>
            <ul className="mt-3 space-y-1.5">
              {(env?.variables ?? []).map((v) => (
                <li key={v.name} className="flex items-center justify-between gap-2 rounded-lg bg-zinc-50 px-3 py-1.5">
                  <code className="truncate text-xs text-zinc-800">{v.name}</code>
                  <span className="flex items-center gap-1">
                    <Badge tone={v.set ? "green" : "red"}>{v.set ? "Set" : "Missing"}</Badge>
                    <CopyButton text={v.name} />
                  </span>
                </li>
              ))}
              {info.optional.map((v) => (
                <li key={v.name} className="flex items-center justify-between gap-2 rounded-lg bg-zinc-50 px-3 py-1.5">
                  <span className="min-w-0">
                    <code className="block truncate text-xs text-zinc-800">{v.name}</code>
                    <span className="block text-[11px] text-zinc-500">Optional · {v.hint}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    {extras && v.name in extras && typeof extras[v.name] === "boolean" && (
                      <Badge tone={extras[v.name] ? "green" : "gray"}>{extras[v.name] ? "Set" : "Not set"}</Badge>
                    )}
                    {extras && typeof extras[v.name] === "string" && <Badge tone="blue">{String(extras[v.name])}</Badge>}
                    <CopyButton text={v.name} />
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={runTest} disabled={test.state === "busy"}>
                <PlugZap className="h-3.5 w-3.5" /> {test.state === "busy" ? "Testing…" : "Test connection"}
              </Button>
              {test.state === "ok" && <span className="text-xs text-emerald-700">{test.message}</span>}
              {test.state === "error" && <span className="text-xs text-red-600">{test.message}</span>}
            </div>
          </div>

          <details className="rounded-xl border border-zinc-200 p-4 text-sm text-zinc-700">
            <summary className="cursor-pointer font-medium text-zinc-900">How to get your {info.name} keys</summary>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-xs">
              {info.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
              <li>
                In Vercel open your project → Settings → Environment Variables, add each variable above, then redeploy.
                For local testing add them to the <code>.env</code> file and restart the server.
              </li>
            </ol>
            <a href={info.dashboard} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-zinc-900 underline">
              Open {info.name} dashboard <ExternalLink className="h-3 w-3" />
            </a>
          </details>

          {info.webhook && (
            <div className="rounded-xl border border-zinc-200 p-4">
              <p className="text-sm font-semibold text-zinc-900">Webhook (recommended)</p>
              <p className="mt-1 text-xs text-zinc-500">{info.webhook.where}. Events: {info.webhook.events}.</p>
              <div className="mt-2 flex items-center gap-1 rounded-lg bg-zinc-50 px-3 py-1.5">
                <code className="min-w-0 flex-1 truncate text-xs text-zinc-800">{webhookUrl}</code>
                <CopyButton text={webhookUrl} />
              </div>
            </div>
          )}

          {gateway.enabled && !configured && gateway.mode === "LIVE" && (
            <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
              Live mode is on but the server keys are missing, so customers will not see {info.name} at checkout.
            </p>
          )}
          {gateway.enabled && !configured && gateway.mode === "TEST" && (
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              No server keys yet: checkout shows a &quot;Sample&quot; payment that marks orders paid without charging. Add the keys to take real test payments.
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
