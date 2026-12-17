"use client";

/**
 * Sending WhatsApp messages from the browser: saves the message in the
 * chat, asks the server route to send it, then updates its status.
 *
 * Sample mode convention: when the server has no Meta keys and
 * settings.simulate is on, the message is marked SENT with
 * waMessageId === SAMPLE_MESSAGE_ID so the inbox can label it "Sample".
 */
import { recordWaMessage, updateWaMessageStatus } from "@/commerce/actions";
import { PAYMENT_METHOD } from "@/commerce/labels";
import { getState, mutate } from "@/commerce/store";
import type { CommerceState, Order, WaMessage, WaTemplate } from "@/commerce/types";
import { formatPrice } from "@/lib/utils";

export const SAMPLE_MESSAGE_ID = "sample";

/** Number of {{n}} placeholders in a template body. */
export function templateParamCount(template: Pick<WaTemplate, "body"> | null | undefined) {
  if (!template) return 0;
  const nums = Array.from(template.body.matchAll(/\{\{(\d+)\}\}/g)).map((m) => Number(m[1]));
  return nums.length ? Math.max(...nums) : 0;
}

/** Template body with {{1}}, {{2}}... replaced by the given values. */
export function renderTemplate(template: Pick<WaTemplate, "body"> | null | undefined, params: string[]) {
  if (!template) return "";
  return template.body.replace(/\{\{(\d+)\}\}/g, (match, n) => {
    const value = params[Number(n) - 1];
    return value && value.trim() ? value : match;
  });
}

/** Full preview text: header, body and footer. */
export function templatePreview(template: WaTemplate | null | undefined, params: string[]) {
  if (!template) return "";
  return [template.header, renderTemplate(template, params), template.footer].filter(Boolean).join("\n\n");
}

function formatDay(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** Replace placeholder tokens such as {customer_name} with order and store values. */
export function resolveParams(
  params: string[],
  order: Order | null,
  state: CommerceState,
  extra: Record<string, string> = {},
) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const values: Record<string, string> = {
    customer_name: order?.customer.name?.split(" ")[0] || "",
    order_number: order?.orderNumber ?? "",
    order_total: order ? formatPrice(order.total) : "",
    item_count: order ? String(order.items.reduce((n, i) => n + i.qty, 0)) : "",
    payment_method: order ? PAYMENT_METHOD[order.paymentMethod] : "",
    tracking_number: order?.delivery?.trackingNumber ?? "",
    delivery_partner: order?.delivery?.partner ?? "",
    expected_date: order?.delivery?.expectedDate ? formatDay(order.delivery.expectedDate) : "",
    tracking_link: order ? `${origin}/track-order?order=${encodeURIComponent(order.orderNumber)}` : "",
    store_name: state.settings.storeName,
    store_phone: state.settings.supportPhone,
    ...extra,
  };
  return params.map((p) => p.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? values[key] || "" : match)));
}

export type SendInput = {
  conversationId: string;
  phone: string;
  kind: "template" | "text";
  text?: string;
  template?: WaTemplate | null;
  /** Final values for {{1}}, {{2}}... (already resolved). */
  params?: string[];
  sentBy: string;
};

export type SendResult = { ok: true; message: WaMessage; sample: boolean } | { ok: false; error: string; message?: WaMessage };

function setWaMessageId(id: string, waMessageId: string) {
  mutate((d) => {
    const m = d.whatsapp.messages.find((x) => x.id === id);
    if (m) m.waMessageId = waMessageId;
  });
}

export async function sendWhatsApp(input: SendInput): Promise<SendResult> {
  const settings = getState().whatsapp.settings;
  if (!settings.enabled) return { ok: false, error: "WhatsApp messaging is turned off in Settings" };

  const params = input.params ?? [];
  const text = input.kind === "text" ? (input.text ?? "").trim() : templatePreview(input.template, params);
  if (!text) return { ok: false, error: "Message is empty" };
  if (input.kind === "template" && !input.template) return { ok: false, error: "Choose a template" };

  const message = recordWaMessage({
    conversationId: input.conversationId,
    direction: "OUT",
    kind: input.kind,
    text,
    templateName: input.template?.name ?? "",
    status: "QUEUED",
    error: "",
    waMessageId: "",
    sentBy: input.sentBy,
  });

  let response: { ok?: boolean; messageId?: string; error?: string; notConfigured?: boolean } = {};
  try {
    const res = await fetch("/api/whatsapp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        input.kind === "text"
          ? { to: input.phone, kind: "text", text }
          : {
              to: input.phone,
              kind: "template",
              template: { name: input.template!.name, language: input.template!.language, bodyParams: params },
            },
      ),
    });
    response = await res.json().catch(() => ({ ok: false, error: `Server error (${res.status})` }));
  } catch {
    response = { ok: false, error: "Network error: could not reach the server" };
  }

  if (response.ok) {
    updateWaMessageStatus(message.id, "SENT");
    if (response.messageId) setWaMessageId(message.id, response.messageId);
    return { ok: true, message, sample: false };
  }
  if (response.notConfigured && getState().whatsapp.settings.simulate) {
    updateWaMessageStatus(message.id, "SENT");
    setWaMessageId(message.id, SAMPLE_MESSAGE_ID);
    return { ok: true, message, sample: true };
  }
  const error = response.error || "Message could not be sent";
  updateWaMessageStatus(message.id, "FAILED", error);
  return { ok: false, error, message };
}
