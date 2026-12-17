import { env } from "@/lib/server/integrations";
import { graph, notConfigured, whatsappReady } from "../meta";

/** Check the server keys by reading the business phone number from Meta. */
export async function POST() {
  if (!whatsappReady()) return notConfigured();
  const result = await graph<{ display_phone_number?: string; verified_name?: string; quality_rating?: string }>(
    `${env("WHATSAPP_PHONE_NUMBER_ID")}?fields=display_phone_number,verified_name,quality_rating`,
  );
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 502 });
  return Response.json({
    ok: true,
    info: {
      displayPhone: result.data.display_phone_number ?? "",
      verifiedName: result.data.verified_name ?? "",
      quality: result.data.quality_rating ?? "",
    },
  });
}
