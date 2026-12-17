/**
 * Shared helpers for the WhatsApp Cloud API routes. The access token is
 * read from server environment variables only.
 */
import { env, isConfigured, whatsappApiVersion } from "@/lib/server/integrations";

export const GRAPH = "https://graph.facebook.com";

export function notConfigured(message = "WhatsApp is not connected. Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID on the server.") {
  return Response.json({ ok: false, notConfigured: true, error: message }, { status: 503 });
}

export function whatsappReady() {
  return isConfigured("whatsapp");
}

/** Call the Graph API with the server token. Returns parsed JSON or a readable error. */
export async function graph<T = unknown>(path: string, init: RequestInit = {}): Promise<{ ok: true; data: T } | { ok: false; error: string; status: number }> {
  const url = `${GRAPH}/${whatsappApiVersion()}/${path.replace(/^\//, "")}`;
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${env("WHATSAPP_ACCESS_TOKEN")}`,
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
      cache: "no-store",
    });
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } } & T;
    if (!res.ok) {
      return { ok: false, error: body?.error?.message || `WhatsApp API error (${res.status})`, status: res.status };
    }
    return { ok: true, data: body as T };
  } catch {
    return { ok: false, error: "Could not reach the WhatsApp API", status: 502 };
  }
}
