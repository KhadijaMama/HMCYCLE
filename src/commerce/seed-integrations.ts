/**
 * Sample settings for payment gateways and WhatsApp. Secret keys are never
 * part of this data: they live in server environment variables (Vercel).
 */
import type { PaymentSettings, WaMessage, WhatsAppState } from "./types";

type At = (daysAgo: number, hour?: number, minute?: number) => string;

export function createSeedPayments(): PaymentSettings {
  return {
    codEnabled: true,
    codMaxAmount: 50000,
    gateways: [
      {
        key: "razorpay",
        enabled: true,
        mode: "TEST",
        displayName: "UPI, Cards, Netbanking & Wallets",
        description: "Pay securely with Razorpay: GPay, PhonePe, Paytm, cards, netbanking and EMI",
        publicKey: "",
        currency: "INR",
        inrPerUnit: 1,
        sortOrder: 1,
      },
      {
        key: "stripe",
        enabled: false,
        mode: "TEST",
        displayName: "Credit / Debit Card",
        description: "Visa, Mastercard, RuPay and international cards via Stripe",
        publicKey: "",
        currency: "INR",
        inrPerUnit: 1,
        sortOrder: 2,
      },
      {
        key: "paypal",
        enabled: false,
        mode: "TEST",
        displayName: "PayPal",
        description: "For customers paying from outside India (charged in USD)",
        publicKey: "",
        currency: "USD",
        inrPerUnit: 84,
        sortOrder: 3,
      },
    ],
  };
}

export function createSeedWhatsApp(at: At): WhatsAppState {
  const conversations = [
    { id: "wa-c1", phone: "919898011111", name: "Aarav Sharma", customerId: "cust-1" },
    { id: "wa-c2", phone: "919898022222", name: "Diya Patel", customerId: "cust-2" },
    { id: "wa-c3", phone: "919898033333", name: "Rohan Verma", customerId: "cust-3" },
    { id: "wa-c4", phone: "919825012345", name: "Nikhil (walk-in enquiry)", customerId: null },
  ];

  let n = 0;
  const msg = (
    conversationId: string,
    direction: "OUT" | "IN",
    text: string,
    when: string,
    extra: Partial<WaMessage> = {},
  ): WaMessage => ({
    id: `wa-m${++n}`,
    conversationId,
    direction,
    kind: "text",
    text,
    templateName: "",
    status: direction === "IN" ? "RECEIVED" : "READ",
    error: "",
    waMessageId: "",
    sentBy: direction === "IN" ? "" : "Harsh Mehta",
    at: when,
    ...extra,
  });

  const messages: WaMessage[] = [
    msg("wa-c1", "OUT", "Hi Aarav, thanks for shopping with HM Cycle! Your order has been placed. We'll message you when it ships.", at(6, 10, 5), {
      kind: "template",
      templateName: "order_placed",
      sentBy: "Automation",
    }),
    msg("wa-c1", "IN", "Thanks! Can I get it delivered on Saturday?", at(6, 10, 22)),
    msg("wa-c1", "OUT", "Sure, we'll schedule delivery in Adajan for Saturday between 11am and 2pm.", at(6, 10, 30)),
    msg("wa-c2", "IN", "Hello, do you have a 20 inch cycle for my 8 year old daughter? Budget around 8000.", at(2, 17, 40)),
    msg("wa-c2", "OUT", "Hi Diya! Yes, we have the Hero Ranger 24\" and a few 20\" options. You can see them here: hmcycle.com/shop-by-age?group=kids", at(2, 17, 52)),
    msg("wa-c2", "IN", "Can I come for a test ride at the Vesu branch tomorrow?", at(2, 18, 3)),
    msg("wa-c3", "OUT", "Hi Rohan, your order is out for delivery today. Our rider will call before arriving.", at(1, 9, 15), {
      kind: "template",
      templateName: "out_for_delivery",
      sentBy: "Automation",
      status: "DELIVERED",
    }),
    msg("wa-c4", "IN", "Is cycle servicing available on Sunday?", at(0, 9, 5)),
  ];

  return {
    settings: {
      enabled: true,
      simulate: true,
      displayPhone: "+91 98765 00000",
      phoneNumberId: "",
      businessAccountId: "",
      apiVersion: "v23.0",
      defaultLanguage: "en",
      automations: [
        { event: "ORDER_PLACED", enabled: true, templateName: "order_placed", language: "en", params: ["{customer_name}", "{order_number}", "{order_total}"] },
        { event: "PAYMENT_RECEIVED", enabled: true, templateName: "payment_received", language: "en", params: ["{customer_name}", "{order_total}", "{order_number}"] },
        { event: "ORDER_CONFIRMED", enabled: false, templateName: "order_confirmed", language: "en", params: ["{customer_name}", "{order_number}"] },
        { event: "ORDER_SHIPPED", enabled: true, templateName: "order_shipped", language: "en", params: ["{customer_name}", "{order_number}", "{delivery_partner}", "{tracking_number}", "{tracking_link}"] },
        { event: "OUT_FOR_DELIVERY", enabled: true, templateName: "out_for_delivery", language: "en", params: ["{customer_name}", "{order_number}"] },
        { event: "ORDER_DELIVERED", enabled: true, templateName: "order_delivered", language: "en", params: ["{customer_name}", "{order_number}"] },
        { event: "ORDER_CANCELLED", enabled: true, templateName: "order_cancelled", language: "en", params: ["{customer_name}", "{order_number}"] },
      ],
    },
    templates: [
      {
        id: "tpl-1",
        name: "order_placed",
        language: "en",
        category: "UTILITY",
        status: "APPROVED",
        header: "Order received",
        body: "Hi {{1}}, thank you for shopping with HM Cycle! Your order {{2}} for {{3}} has been placed. We'll send you an update when it ships.",
        footer: "HM Cycle, Surat",
        buttons: ["Track order"],
      },
      {
        id: "tpl-2",
        name: "payment_received",
        language: "en",
        category: "UTILITY",
        status: "APPROVED",
        header: "",
        body: "Hi {{1}}, we have received your payment of {{2}} for order {{3}}. Thank you!",
        footer: "HM Cycle, Surat",
        buttons: [],
      },
      {
        id: "tpl-3",
        name: "order_confirmed",
        language: "en",
        category: "UTILITY",
        status: "APPROVED",
        header: "",
        body: "Hi {{1}}, your order {{2}} is confirmed and being prepared at our Surat warehouse.",
        footer: "",
        buttons: [],
      },
      {
        id: "tpl-4",
        name: "order_shipped",
        language: "en",
        category: "UTILITY",
        status: "APPROVED",
        header: "Your order is on the way",
        body: "Hi {{1}}, your order {{2}} has been shipped with {{3}}. Tracking number: {{4}}. Track it here: {{5}}",
        footer: "HM Cycle, Surat",
        buttons: ["Track order"],
      },
      {
        id: "tpl-5",
        name: "out_for_delivery",
        language: "en",
        category: "UTILITY",
        status: "APPROVED",
        header: "",
        body: "Hi {{1}}, your order {{2}} is out for delivery today. Our delivery partner will call you before arriving.",
        footer: "",
        buttons: [],
      },
      {
        id: "tpl-6",
        name: "order_delivered",
        language: "en",
        category: "UTILITY",
        status: "APPROVED",
        header: "",
        body: "Hi {{1}}, your order {{2}} has been delivered. Enjoy the ride! Need a free first service? Just reply to this message.",
        footer: "HM Cycle, Surat",
        buttons: ["Book free service"],
      },
      {
        id: "tpl-7",
        name: "order_cancelled",
        language: "en",
        category: "UTILITY",
        status: "APPROVED",
        header: "",
        body: "Hi {{1}}, your order {{2}} has been cancelled. If you paid online, the refund will reach your account in 5–7 working days.",
        footer: "",
        buttons: [],
      },
      {
        id: "tpl-8",
        name: "festive_offer",
        language: "en",
        category: "MARKETING",
        status: "APPROVED",
        header: "Festive offer at HM Cycle",
        body: "Hi {{1}}, celebrate with a new ride! Use code {{2}} to get {{3}} off on bicycles and e-bikes. Visit our Adajan or Vesu store or shop online.",
        footer: "Reply STOP to unsubscribe",
        buttons: ["Shop now"],
      },
      {
        id: "tpl-9",
        name: "service_reminder",
        language: "en",
        category: "UTILITY",
        status: "PENDING",
        header: "",
        body: "Hi {{1}}, it's time for your cycle's free service. Visit HM Cycle {{2}} any day between 10am and 8pm.",
        footer: "",
        buttons: [],
      },
    ],
    conversations: conversations.map((c) => {
      const list = messages.filter((m) => m.conversationId === c.id);
      const inbound = list.filter((m) => m.direction === "IN");
      const last = list[list.length - 1];
      return {
        ...c,
        lastMessageAt: last?.at ?? at(0),
        lastInboundAt: inbound[inbound.length - 1]?.at ?? null,
        unread: last?.direction === "IN" ? 1 : 0,
      };
    }),
    messages,
  };
}
