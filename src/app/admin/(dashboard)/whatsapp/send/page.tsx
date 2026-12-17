"use client";

import { useState } from "react";
import { ensureWaConversation, normalizeWaPhone } from "@/commerce/actions";
import { useCommerce } from "@/commerce/store";
import type { Order } from "@/commerce/types";
import { useStaffSession } from "@/admin/session";
import { Badge, Button, Card, Checkbox, Field, Modal, PageHeader, SearchInput, Select, Textarea } from "@/admin/ui";
import { renderTemplate, resolveParams, sendWhatsApp, templateParamCount } from "@/components/whatsapp/waClient";
import { ParamInputs, SampleModeBanner, WaNav, WaPreview, formatPhone, useWaServerStatus } from "@/admin/components/whatsapp/WaShared";
import { cn } from "@/lib/utils";

type Recipient = { key: string; phone: string; name: string; customerId: string | null };
type Outcome = { recipient: Recipient; ok: boolean; error: string };
type Filter = "all" | "with-orders" | "no-orders";

export default function WhatsAppSendPage() {
  const state = useCommerce();
  const { staff } = useStaffSession();
  const server = useWaServerStatus();
  const wa = state.whatsapp;

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [pasted, setPasted] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [values, setValues] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [results, setResults] = useState<Outcome[] | null>(null);

  const approved = wa.templates.filter((t) => t.status === "APPROVED");
  const template = approved.find((t) => t.id === templateId) ?? null;
  const count = templateParamCount(template);

  const orderCount = new Map<string, number>();
  const latestOrder = new Map<string, Order>();
  for (const o of state.orders) {
    if (!o.customerId) continue;
    orderCount.set(o.customerId, (orderCount.get(o.customerId) ?? 0) + 1);
    const prev = latestOrder.get(o.customerId);
    if (!prev || prev.createdAt < o.createdAt) latestOrder.set(o.customerId, o);
  }

  const q = search.trim().toLowerCase();
  const customers = state.customers.filter((c) => {
    if (c.blocked) return false;
    const n = orderCount.get(c.id) ?? 0;
    if (filter === "with-orders" && n === 0) return false;
    if (filter === "no-orders" && n > 0) return false;
    return !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.email.toLowerCase().includes(q);
  });
  const allVisibleSelected = customers.length > 0 && customers.every((c) => selected.includes(c.id));

  const pastedNumbers = pasted
    .split(/\n|,/)
    .map((line) => normalizeWaPhone(line))
    .filter((n) => n.length >= 10 && n.length <= 15);

  const recipients: Recipient[] = [];
  const seen = new Set<string>();
  for (const id of selected) {
    const c = state.customers.find((x) => x.id === id);
    if (!c) continue;
    const phone = normalizeWaPhone(c.phone);
    if (seen.has(phone)) continue;
    seen.add(phone);
    recipients.push({ key: c.id, phone, name: c.name, customerId: c.id });
  }
  for (const phone of pastedNumbers) {
    if (seen.has(phone)) continue;
    seen.add(phone);
    recipients.push({ key: phone, phone, name: "", customerId: null });
  }

  const paramsFor = (r: Recipient) => {
    const order = r.customerId ? latestOrder.get(r.customerId) ?? null : null;
    return resolveParams(values.slice(0, count), order, state, { customer_name: r.name.split(" ")[0] || "Customer" });
  };
  const sample = recipients[0];
  const previewParams = sample ? paramsFor(sample) : resolveParams(values.slice(0, count), null, state, { customer_name: "Customer" });
  const valuesFilled = Array.from({ length: count }, (_, i) => values[i] ?? "").every((v) => v.trim());
  const busy = progress !== null && progress.done < progress.total;

  const toggle = (id: string) => setSelected((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  const send = async () => {
    if (!template) return;
    setConfirmOpen(false);
    setResults(null);
    const list = [...recipients];
    setProgress({ done: 0, total: list.length });
    const out: Outcome[] = [];
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      const params = paramsFor(r).map((v) => v || "-");
      const chat = ensureWaConversation(r.phone, r.name, r.customerId);
      const result = await sendWhatsApp({
        conversationId: chat.id,
        phone: chat.phone,
        kind: "template",
        template,
        params,
        sentBy: staff?.name ?? "Staff",
      });
      out.push({ recipient: r, ok: result.ok, error: result.ok ? "" : result.error });
      setProgress({ done: i + 1, total: list.length });
    }
    setResults(out);
  };

  const sentCount = results?.filter((r) => r.ok).length ?? 0;

  return (
    <div>
      <PageHeader title="WhatsApp" subtitle="Send an approved template message to many customers at once." />
      <WaNav />
      {!server.loading && <SampleModeBanner configured={server.configured} simulate={wa.settings.simulate} />}

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <Card title="1. Choose recipients" actions={<Badge tone="lime">{recipients.length} selected</Badge>}>
            <div className="flex flex-col gap-3 sm:flex-row">
              <SearchInput value={search} onChange={setSearch} placeholder="Search customers" className="flex-1" />
              <Select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className="sm:w-56">
                <option value="all">All customers</option>
                <option value="with-orders">Customers with orders</option>
                <option value="no-orders">Customers with no orders</option>
              </Select>
            </div>
            <div className="mt-3 flex items-center justify-between border-b border-zinc-100 pb-2">
              <Checkbox
                checked={allVisibleSelected}
                onChange={(v) =>
                  setSelected((list) =>
                    v ? Array.from(new Set([...list, ...customers.map((c) => c.id)])) : list.filter((id) => !customers.some((c) => c.id === id)),
                  )
                }
                label={`Select all shown (${customers.length})`}
              />
              {selected.length > 0 && (
                <button type="button" onClick={() => setSelected([])} className="text-xs text-zinc-500 hover:text-zinc-900">
                  Clear
                </button>
              )}
            </div>
            <ul className="max-h-72 divide-y divide-zinc-100 overflow-y-auto">
              {customers.map((c) => (
                <li key={c.id} className="py-2">
                  <Checkbox
                    checked={selected.includes(c.id)}
                    onChange={() => toggle(c.id)}
                    label={
                      <span>
                        <span className="font-medium text-zinc-900">{c.name}</span>{" "}
                        <span className="text-zinc-500">{formatPhone(normalizeWaPhone(c.phone))}</span>
                      </span>
                    }
                    hint={`${orderCount.get(c.id) ?? 0} order(s)`}
                  />
                </li>
              ))}
              {customers.length === 0 && <li className="py-6 text-center text-sm text-zinc-500">No customers match.</li>}
            </ul>
            <Field label="Other numbers" hint="One per line. 10-digit Indian numbers get +91 added." className="mt-4">
              <Textarea rows={3} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder={"98765 43210\n919825012345"} />
            </Field>
          </Card>

          <Card title="2. Choose template and values">
            <div className="space-y-4">
              <Field label="Template" hint="Only templates approved by Meta can be sent to customers who have not messaged you.">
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
              <ParamInputs
                template={template}
                values={values}
                onChange={setValues}
                hint="Use {customer_name} to greet each person by name. Order placeholders use each customer's latest order."
              />
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Preview">
            <WaPreview template={template} body={template ? renderTemplate(template, previewParams) : ""} />
            {sample && template && <p className="mt-2 text-xs text-zinc-500">Shown for {sample.name || formatPhone(sample.phone)}.</p>}
            <Button className="mt-4 w-full" disabled={!template || !valuesFilled || recipients.length === 0 || busy} onClick={() => setConfirmOpen(true)}>
              Send to {recipients.length} {recipients.length === 1 ? "person" : "people"}
            </Button>
            {progress && (
              <div className="mt-4">
                <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full bg-lime-400 transition-all" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
                </div>
                <p className="mt-1 text-xs text-zinc-500">{progress.done} of {progress.total} processed</p>
              </div>
            )}
          </Card>

          {results && (
            <Card title="Result" actions={<Badge tone={sentCount === results.length ? "green" : "amber"}>{sentCount}/{results.length} sent</Badge>}>
              <ul className="max-h-72 space-y-1.5 overflow-y-auto text-sm">
                {results.map((r) => (
                  <li key={r.recipient.key} className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate text-zinc-800">{r.recipient.name || formatPhone(r.recipient.phone)}</span>
                      {!r.ok && <span className="block text-xs text-red-600">{r.error}</span>}
                    </span>
                    <span className={cn("shrink-0 text-xs font-medium", r.ok ? "text-emerald-700" : "text-red-600")}>{r.ok ? "Sent" : "Failed"}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Send messages?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button onClick={() => void send()}>Send now</Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-zinc-600">
          <p>
            The template <strong className="text-zinc-900">{template?.name}</strong> will be sent to{" "}
            <strong className="text-zinc-900">{recipients.length}</strong> {recipients.length === 1 ? "number" : "numbers"}.
          </p>
          {template?.category === "MARKETING" && (
            <p className="rounded-lg bg-amber-50 p-3 text-amber-900">
              This is a marketing template. Send it only to customers who agreed to receive offers on WhatsApp, or Meta may limit your number.
            </p>
          )}
          {!server.configured && (
            <p className="text-xs text-zinc-500">
              {wa.settings.simulate ? "Sample mode: messages are saved in the chats but not delivered." : "WhatsApp is not connected, so these messages will fail."}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
