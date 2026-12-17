import { env, jsonError } from "@/lib/server/integrations";
import { graph, notConfigured, whatsappReady } from "../meta";

type SendBody = {
  to?: string;
  kind?: "template" | "text";
  text?: string;
  template?: { name?: string; language?: string; bodyParams?: string[] };
};

/** Send one WhatsApp message (template or free text) through the Cloud API. */
export async function POST(request: Request) {
  let body: SendBody;
  try {
    body = (await request.json()) as SendBody;
  } catch {
    return jsonError("Invalid request");
  }

  const to = String(body.to ?? "").replace(/\D/g, "");
  if (to.length < 10 || to.length > 15) return jsonError("Enter a phone number with country code (10–15 digits)");

  let payload: Record<string, unknown>;
  if (body.kind === "text") {
    const text = String(body.text ?? "").trim();
    if (!text) return jsonError("Message is empty");
    if (text.length > 4096) return jsonError("Message is longer than 4096 characters");
    payload = { messaging_product: "whatsapp", recipient_type: "individual", to, type: "text", text: { preview_url: true, body: text } };
  } else if (body.kind === "template") {
    const name = String(body.template?.name ?? "").trim();
    const language = String(body.template?.language ?? "en").trim() || "en";
    if (!/^[a-z0-9_]+$/.test(name)) return jsonError("Invalid template name");
    const params = (body.template?.bodyParams ?? []).map((p) => String(p ?? "").slice(0, 1024));
    if (params.some((p) => !p.trim())) return jsonError("Fill in every template value");
    payload = {
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name,
        language: { code: language },
        ...(params.length ? { components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }] } : {}),
      },
    };
  } else {
    return jsonError("Choose template or text");
  }

  if (!whatsappReady()) return notConfigured();

  const result = await graph<{ messages?: { id: string }[] }>(`${env("WHATSAPP_PHONE_NUMBER_ID")}/messages`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: result.status >= 500 ? 502 : 400 });
  return Response.json({ ok: true, messageId: result.data.messages?.[0]?.id ?? "" });
}
