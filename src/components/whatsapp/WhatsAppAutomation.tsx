"use client";

import { useEffect } from "react";
import { ensureWaConversation } from "@/commerce/actions";
import { onOrderEvent } from "@/commerce/events";
import { getState } from "@/commerce/store";
import type { WaEvent } from "@/commerce/types";
import { resolveParams, sendWhatsApp, templateParamCount } from "./waClient";

/** Sends the WhatsApp template set for an order event (Settings → Automations). */
async function runAutomation(event: WaEvent, orderId: string) {
  const state = getState();
  const settings = state.whatsapp.settings;
  if (!settings.enabled) return;
  const rule = settings.automations.find((a) => a.event === event && a.enabled && a.templateName);
  if (!rule) return;
  const order = state.orders.find((o) => o.id === orderId);
  if (!order || order.channel === "SHOP" || !order.customer.phone) return;
  const template =
    state.whatsapp.templates.find((t) => t.name === rule.templateName && t.language === rule.language) ??
    state.whatsapp.templates.find((t) => t.name === rule.templateName);
  if (!template || template.status !== "APPROVED") return;

  const count = templateParamCount(template);
  const params = resolveParams(rule.params.slice(0, count), order, state).map((v) => v || "-");
  while (params.length < count) params.push("-");

  const chat = ensureWaConversation(order.customer.phone, order.customer.name, order.customerId);
  await sendWhatsApp({ conversationId: chat.id, phone: chat.phone, kind: "template", template, params, sentBy: "Automation" });
}

/** Mount once (shop and admin). Renders nothing. */
export function WhatsAppAutomation() {
  useEffect(
    () =>
      onOrderEvent((event, orderId) => {
        void runAutomation(event, orderId);
      }),
    [],
  );
  return null;
}
