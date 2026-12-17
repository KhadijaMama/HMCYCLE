import { env } from "@/lib/server/integrations";
import type { WaTemplate, WaTemplateCategory, WaTemplateStatus } from "@/commerce/types";
import { graph, notConfigured, whatsappReady } from "../meta";

type MetaComponent = {
  type: "HEADER" | "BODY" | "FOOTER" | "BUTTONS";
  format?: string;
  text?: string;
  buttons?: { text?: string }[];
};

type MetaTemplate = {
  id: string;
  name: string;
  language: string;
  status: string;
  category: string;
  components?: MetaComponent[];
};

const CATEGORIES: WaTemplateCategory[] = ["UTILITY", "MARKETING", "AUTHENTICATION"];
const STATUSES: WaTemplateStatus[] = ["APPROVED", "PENDING", "REJECTED", "PAUSED"];

/** Message templates of the WhatsApp Business Account, mapped to the store's shape. */
export async function GET() {
  if (!whatsappReady()) return notConfigured();
  const waba = env("WHATSAPP_BUSINESS_ACCOUNT_ID");
  if (!waba) return notConfigured("Add WHATSAPP_BUSINESS_ACCOUNT_ID on the server to load templates.");

  const result = await graph<{ data?: MetaTemplate[] }>(
    `${waba}/message_templates?fields=name,language,status,category,components&limit=200`,
  );
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 502 });

  const templates: WaTemplate[] = (result.data.data ?? []).map((t) => {
    const find = (type: MetaComponent["type"]) => t.components?.find((c) => c.type === type);
    const header = find("HEADER");
    const category = t.category?.toUpperCase() as WaTemplateCategory;
    const status = t.status?.toUpperCase() as WaTemplateStatus;
    return {
      id: t.id,
      name: t.name,
      language: t.language,
      category: CATEGORIES.includes(category) ? category : "UTILITY",
      status: STATUSES.includes(status) ? status : "PENDING",
      header: header?.format === "TEXT" || !header?.format ? header?.text ?? "" : "",
      body: find("BODY")?.text ?? "",
      footer: find("FOOTER")?.text ?? "",
      buttons: (find("BUTTONS")?.buttons ?? []).map((b) => b.text ?? "").filter(Boolean),
    };
  });
  return Response.json({ ok: true, templates });
}
