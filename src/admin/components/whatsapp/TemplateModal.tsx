"use client";

import { useMemo, useState } from "react";
import { useCommerce } from "@/commerce/store";
import type { Order, WaTemplate } from "@/commerce/types";
import { Badge, Button, Field, Modal, Select } from "@/admin/ui";
import { renderTemplate, resolveParams, templateParamCount } from "@/components/whatsapp/waClient";
import { ParamInputs, WaPreview } from "./WaShared";

/** Choose an approved template, fill its values and send. */
export function TemplateModal({
  open,
  onClose,
  onSend,
  order,
  customerName,
  sending,
}: {
  open: boolean;
  onClose: () => void;
  onSend: (template: WaTemplate, params: string[]) => void;
  /** Latest order of this contact, used for {order_number} etc. */
  order: Order | null;
  customerName: string;
  sending: boolean;
}) {
  const state = useCommerce();
  const approved = useMemo(() => state.whatsapp.templates.filter((t) => t.status === "APPROVED"), [state.whatsapp.templates]);
  const [templateId, setTemplateId] = useState("");
  const [values, setValues] = useState<string[]>([]);
  const template = approved.find((t) => t.id === templateId) ?? null;
  const count = templateParamCount(template);
  const resolved = resolveParams(values.slice(0, count), order, state, { customer_name: customerName.split(" ")[0] || customerName });
  const complete = template && Array.from({ length: count }, (_, i) => resolved[i] ?? "").every((v) => v.trim());

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send a template message"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button disabled={!complete || sending} onClick={() => template && onSend(template, resolved.slice(0, count))}>
            {sending ? "Sending…" : "Send"}
          </Button>
        </>
      }
    >
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-4">
          <Field label="Template" hint="Only templates approved by Meta can be sent.">
            <Select
              value={templateId}
              onChange={(e) => {
                setTemplateId(e.target.value);
                setValues([]);
              }}
            >
              <option value="">Choose a template</option>
              {approved.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.language}) · {t.category.toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>
          {template?.category === "MARKETING" && (
            <Badge tone="amber">Marketing: send only to customers who agreed to receive offers</Badge>
          )}
          <ParamInputs template={template} values={values} onChange={setValues} hint="Placeholders are filled from this contact's latest order." />
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-zinc-700">Preview</p>
          <WaPreview template={template} body={template ? renderTemplate(template, resolved) : ""} />
        </div>
      </div>
    </Modal>
  );
}
