import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/server/integrations";

/**
 * Meta webhook for WhatsApp.
 *
 * GET:  verification handshake when you save the callback URL in Meta.
 * POST: incoming messages and delivery statuses.
 *
 * Sample mode has no database, so incoming messages are NOT stored here:
 * they are only checked and acknowledged. When the backend is connected it
 * must save them (conversation by phone number, message text, status
 * updates by message id) and the admin inbox will then load them.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const verifyToken = env("WHATSAPP_VERIFY_TOKEN");
  if (params.get("hub.mode") === "subscribe" && verifyToken && params.get("hub.verify_token") === verifyToken) {
    return new Response(params.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Forbidden", { status: 403 });
}

type WebhookBody = {
  object?: string;
  entry?: {
    changes?: {
      field?: string;
      value?: {
        contacts?: { wa_id?: string; profile?: { name?: string } }[];
        messages?: { from?: string; id?: string; timestamp?: string; type?: string; text?: { body?: string } }[];
        statuses?: { id?: string; status?: string; recipient_id?: string; errors?: { title?: string }[] }[];
      };
    }[];
  }[];
};

function validSignature(raw: string, header: string | null, secret: string) {
  if (!header?.startsWith("sha256=")) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const received = Buffer.from(header.slice(7));
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export async function POST(request: Request) {
  const raw = await request.text();
  const secret = env("WHATSAPP_APP_SECRET");
  if (secret && !validSignature(raw, request.headers.get("x-hub-signature-256"), secret)) {
    return new Response("Invalid signature", { status: 401 });
  }

  let body: WebhookBody;
  try {
    body = JSON.parse(raw) as WebhookBody;
  } catch {
    return new Response("OK", { status: 200 });
  }

  const messages: { from: string; name: string; id: string; type: string; text: string; at: string }[] = [];
  const statuses: { id: string; status: string; to: string; error: string }[] = [];
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      if (!value) continue;
      for (const m of value.messages ?? []) {
        const contact = value.contacts?.find((c) => c.wa_id === m.from);
        messages.push({
          from: m.from ?? "",
          name: contact?.profile?.name ?? "",
          id: m.id ?? "",
          type: m.type ?? "",
          text: m.text?.body ?? `[${m.type ?? "message"}]`,
          at: m.timestamp ? new Date(Number(m.timestamp) * 1000).toISOString() : new Date().toISOString(),
        });
      }
      for (const s of value.statuses ?? []) {
        statuses.push({ id: s.id ?? "", status: s.status ?? "", to: s.recipient_id ?? "", error: s.errors?.[0]?.title ?? "" });
      }
    }
  }

  // TODO(backend): save `messages` to the conversation for each phone number
  // and apply `statuses` (sent / delivered / read / failed) by message id.
  if (messages.length || statuses.length) {
    console.info(`[whatsapp webhook] ${messages.length} message(s), ${statuses.length} status update(s)`);
  }

  return new Response("OK", { status: 200 });
}
