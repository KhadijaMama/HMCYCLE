"use client";

import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { saveWhatsAppSettings } from "@/commerce/actions";
import { WA_EVENT, WA_PLACEHOLDERS } from "@/commerce/labels";
import { useCommerce } from "@/commerce/store";
import type { WaAutomation, WaEvent, WhatsAppSettings } from "@/commerce/types";
import { Badge, Button, Card, Checkbox, Field, Input, PageHeader, Select, useNotify } from "@/admin/ui";
import { renderTemplate, resolveParams, templateParamCount } from "@/components/whatsapp/waClient";
import { CopyButton, WaNav, WaPreview, useWaServerStatus } from "@/admin/components/whatsapp/WaShared";
import { useNow } from "@/admin/components/whatsapp/useNow";

const EVENTS = Object.keys(WA_EVENT) as WaEvent[];

function withAllEvents(settings: WhatsAppSettings): WhatsAppSettings {
  const automations: WaAutomation[] = EVENTS.map(
    (event) =>
      settings.automations.find((a) => a.event === event) ?? { event, enabled: false, templateName: "", language: settings.defaultLanguage || "en", params: [] },
  );
  return { ...settings, automations };
}

export default function WhatsAppSettingsPage() {
  const state = useCommerce();
  const notify = useNotify();
  const server = useWaServerStatus();
  const now = useNow(60000);
  const [draft, setDraft] = useState<WhatsAppSettings | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  const saved = withAllEvents(state.whatsapp.settings);
  const form = draft ?? saved;
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(saved);
  const set = (patch: Partial<WhatsAppSettings>) => setDraft({ ...form, ...patch });
  const setRule = (event: WaEvent, patch: Partial<WaAutomation>) =>
    set({ automations: form.automations.map((a) => (a.event === event ? { ...a, ...patch } : a)) });

  const templates = state.whatsapp.templates;
  const templateNames = Array.from(new Set(templates.map((t) => t.name)));
  const latestOrder = [...state.orders].filter((o) => o.channel === "ONLINE").sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  const origin = now > 0 && typeof window !== "undefined" ? window.location.origin : "https://your-domain.com";
  const webhookUrl = `${origin}/api/whatsapp/webhook`;

  const test = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/whatsapp/test", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string; info?: { displayPhone: string; verifiedName: string; quality: string } };
      setTestResult(
        data.ok && data.info
          ? { ok: true, text: `Connected: ${data.info.verifiedName || "WhatsApp Business"} · ${data.info.displayPhone}${data.info.quality ? ` · quality ${data.info.quality.toLowerCase()}` : ""}` }
          : { ok: false, text: data.error || "Connection failed" },
      );
    } catch {
      setTestResult({ ok: false, text: "Network error: could not reach the server" });
    } finally {
      setTesting(false);
    }
  };

  const save = () => {
    if (notify(saveWhatsAppSettings(form), "WhatsApp settings saved")) setDraft(null);
  };

  const envRows = [
    ...server.variables,
    { name: "WHATSAPP_BUSINESS_ACCOUNT_ID", set: Boolean(server.extras.WHATSAPP_BUSINESS_ACCOUNT_ID) },
    { name: "WHATSAPP_APP_SECRET", set: Boolean(server.extras.WHATSAPP_APP_SECRET) },
    { name: "WHATSAPP_VERIFY_TOKEN", set: Boolean(server.extras.WHATSAPP_VERIFY_TOKEN) },
  ];

  return (
    <div className="pb-24">
      <PageHeader title="WhatsApp" subtitle="Connect your WhatsApp Business number and choose automatic order messages." />
      <WaNav />

      <div className="space-y-5">
        <Card title="General">
          <div className="space-y-4">
            <Checkbox checked={form.enabled} onChange={(v) => set({ enabled: v })} label="Turn on WhatsApp messaging" hint="When off, no messages are sent (manual or automatic)." />
            <Checkbox
              checked={form.simulate}
              onChange={(v) => set({ simulate: v })}
              label="Sample mode when the server is not connected"
              hint="Messages are saved in Chats and marked “Sample” instead of failing. Turn off once your Meta keys are added."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="WhatsApp business number (shown to staff)">
                <Input value={form.displayPhone} onChange={(e) => set({ displayPhone: e.target.value })} placeholder="+91 98765 00000" />
              </Field>
              <Field label="Default template language" hint="e.g. en, en_US, hi, gu">
                <Input value={form.defaultLanguage} onChange={(e) => set({ defaultLanguage: e.target.value })} />
              </Field>
              <Field label="Phone number ID" hint="For reference only. The server uses WHATSAPP_PHONE_NUMBER_ID.">
                <Input value={form.phoneNumberId} onChange={(e) => set({ phoneNumberId: e.target.value })} />
              </Field>
              <Field label="WhatsApp Business Account ID" hint="For reference only. The server uses WHATSAPP_BUSINESS_ACCOUNT_ID.">
                <Input value={form.businessAccountId} onChange={(e) => set({ businessAccountId: e.target.value })} />
              </Field>
              <Field label="Graph API version" hint="The server uses WHATSAPP_API_VERSION if set.">
                <Input value={form.apiVersion} onChange={(e) => set({ apiVersion: e.target.value })} />
              </Field>
            </div>
          </div>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card
            title="Server keys"
            actions={
              server.loading ? null : server.configured ? <Badge tone="green">Connected</Badge> : <Badge tone="amber">Not connected</Badge>
            }
          >
            <p className="mb-3 text-xs text-zinc-500">
              Secret keys are never stored in the browser or this panel. They are set as environment variables on the server. This list only shows whether each one is set.
            </p>
            <ul className="divide-y divide-zinc-100">
              {envRows.map((v) => (
                <li key={v.name} className="flex items-center gap-2 py-2">
                  {v.set ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="h-4 w-4 shrink-0 text-zinc-300" />}
                  <code className="min-w-0 flex-1 truncate text-xs text-zinc-800">{v.name}</code>
                  <span className={v.set ? "text-xs text-emerald-700" : "text-xs text-zinc-400"}>{v.set ? "Set" : "Missing"}</span>
                  <CopyButton text={v.name} />
                </li>
              ))}
            </ul>
            <ol className="mt-4 list-decimal space-y-1.5 pl-4 text-xs text-zinc-600">
              <li>Go to <strong>developers.facebook.com</strong> → your app → <strong>WhatsApp</strong> → <strong>API Setup</strong>. Copy the Phone number ID and WhatsApp Business Account ID.</li>
              <li>Create a permanent token: <strong>business.facebook.com</strong> → Business settings → <strong>System users</strong> → add a user, give it your app and WhatsApp account, then <strong>Generate token</strong> with whatsapp_business_messaging and whatsapp_business_management.</li>
              <li>App secret: your app → <strong>Settings → Basic</strong> → App secret.</li>
              <li>In <strong>Vercel</strong> → Project → Settings → <strong>Environment Variables</strong>, add the variables above, then <strong>redeploy</strong>.</li>
            </ol>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button variant="secondary" onClick={() => void test()} disabled={testing || !server.configured}>
                {testing ? "Testing…" : "Test connection"}
              </Button>
              {testResult && <p className={testResult.ok ? "text-xs text-emerald-700" : "text-xs text-red-600"}>{testResult.text}</p>}
            </div>
          </Card>

          <Card title="Webhook (incoming messages and delivery status)">
            <div className="space-y-4 text-sm text-zinc-600">
              <Field label="Callback URL">
                <div className="flex gap-2">
                  <Input readOnly value={webhookUrl} />
                  <CopyButton text={webhookUrl} />
                </div>
              </Field>
              <ol className="list-decimal space-y-1.5 pl-4 text-xs">
                <li>Choose any secret text and save it as <code>WHATSAPP_VERIFY_TOKEN</code> on the server.</li>
                <li>In your Meta app → <strong>WhatsApp → Configuration</strong> → Webhook, paste the callback URL and the same verify token, then press Verify and save.</li>
                <li>Under Webhook fields, subscribe to <strong>messages</strong>.</li>
              </ol>
              <p className="rounded-lg bg-zinc-50 p-3 text-xs">
                The webhook checks every request with your app secret. In sample mode there is no database, so incoming messages are received but not saved. They will appear in Chats once the backend is connected.
              </p>
            </div>
          </Card>
        </div>

        <Card title="Automatic order messages">
          <p className="mb-4 text-xs text-zinc-500">
            Choose an approved template for each order event. Fill each value with a placeholder such as {"{customer_name}"} or fixed text. Messages go to the phone number on the online order.
          </p>
          <div className="space-y-4">
            {form.automations.map((rule) => {
              const template =
                templates.find((t) => t.name === rule.templateName && t.language === rule.language) ??
                templates.find((t) => t.name === rule.templateName) ??
                null;
              const count = templateParamCount(template);
              const preview = template ? renderTemplate(template, resolveParams(rule.params.slice(0, count), latestOrder, state)) : "";
              return (
                <div key={rule.event} className="rounded-xl border border-zinc-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <Checkbox
                      checked={rule.enabled}
                      onChange={(v) => setRule(rule.event, { enabled: v })}
                      label={<span className="font-semibold text-zinc-900">{WA_EVENT[rule.event].label}</span>}
                      hint={WA_EVENT[rule.event].hint}
                    />
                    {template && template.status !== "APPROVED" && <Badge tone="amber">Template is {template.status.toLowerCase()}</Badge>}
                  </div>
                  <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
                    <div className="space-y-3">
                      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
                        <Field label="Template">
                          <Select
                            value={rule.templateName}
                            onChange={(e) => {
                              const name = e.target.value;
                              const t = templates.find((x) => x.name === name);
                              setRule(rule.event, { templateName: name, language: t?.language ?? rule.language, params: [] });
                            }}
                          >
                            <option value="">No message</option>
                            {templateNames.map((name) => (
                              <option key={name} value={name}>{name}</option>
                            ))}
                          </Select>
                        </Field>
                        <Field label="Language">
                          <Input value={rule.language} onChange={(e) => setRule(rule.event, { language: e.target.value })} />
                        </Field>
                      </div>
                      {Array.from({ length: count }, (_, i) => (
                        <div key={i}>
                          <div className="flex items-center gap-2">
                            <span className="w-10 shrink-0 font-mono text-xs text-zinc-500">{`{{${i + 1}}}`}</span>
                            <Input
                              value={rule.params[i] ?? ""}
                              onChange={(e) => {
                                const params = Array.from({ length: count }, (_, j) => rule.params[j] ?? "");
                                params[i] = e.target.value;
                                setRule(rule.event, { params });
                              }}
                              placeholder="{customer_name}"
                            />
                          </div>
                          <div className="ml-12 mt-1 flex flex-wrap gap-1">
                            {WA_PLACEHOLDERS.map((p) => (
                              <button
                                key={p.token}
                                type="button"
                                title={p.label}
                                onClick={() => {
                                  const params = Array.from({ length: count }, (_, j) => rule.params[j] ?? "");
                                  params[i] = p.token;
                                  setRule(rule.event, { params });
                                }}
                                className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] text-zinc-600 hover:border-zinc-400 hover:text-zinc-900"
                              >
                                {p.token}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div>
                      <p className="mb-1.5 text-xs font-semibold text-zinc-700">
                        Preview {latestOrder ? `(order ${latestOrder.orderNumber})` : ""}
                      </p>
                      <WaPreview template={template} body={preview} empty="Choose a template to see the message" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
          <div className="mx-auto flex max-w-5xl items-center justify-end gap-2">
            <p className="mr-auto text-sm text-zinc-600">You have unsaved changes.</p>
            <Button variant="secondary" onClick={() => setDraft(null)}>Discard</Button>
            <Button onClick={save}>Save settings</Button>
          </div>
        </div>
      )}
    </div>
  );
}
