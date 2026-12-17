"use client";

import { useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { saveSettings } from "@/commerce/actions";
import { resetDemoData, useCommerce } from "@/commerce/store";
import type { Settings } from "@/commerce/types";
import { Button, Card, ConfirmModal, Field, Input, PageHeader, Textarea, numberInput, useNotify } from "@/admin/ui";

export default function SettingsPage() {
  const state = useCommerce();
  return <SettingsForm key={JSON.stringify(state.settings)} initial={state.settings} />;
}

function SettingsForm({ initial }: { initial: Settings }) {
  const notify = useNotify();
  const [form, setForm] = useState<Settings>(initial);
  const [resetOpen, setResetOpen] = useState(false);
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setForm((f) => ({ ...f, [key]: value }));

  const partners = form.deliveryPartners;
  const setPartner = (i: number, value: string) => set("deliveryPartners", partners.map((p, j) => (j === i ? value : p)));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    notify(saveSettings(form), "Settings saved");
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Store details, shipping charges, numbering and delivery partners" />

      <form onSubmit={submit} className="space-y-6">
        <Card title="Store details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Store name" required>
              <Input value={form.storeName} onChange={(e) => set("storeName", e.target.value)} required />
            </Field>
            <Field label="GSTIN" hint="Printed on invoices">
              <Input value={form.gstin} onChange={(e) => set("gstin", e.target.value.toUpperCase())} />
            </Field>
            <Field label="Support phone">
              <Input value={form.supportPhone} onChange={(e) => set("supportPhone", e.target.value)} />
            </Field>
            <Field label="Support email">
              <Input type="email" value={form.supportEmail} onChange={(e) => set("supportEmail", e.target.value)} />
            </Field>
            <Field label="Registered address" className="sm:col-span-2">
              <Textarea value={form.address} onChange={(e) => set("address", e.target.value)} rows={2} />
            </Field>
          </div>
        </Card>

        <Card title="Shipping and stock">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Shipping fee (₹)">
              <Input type="number" min={0} value={form.shippingFee} onChange={(e) => set("shippingFee", numberInput(e.target.value))} />
            </Field>
            <Field label="Free shipping above (₹)" hint="Order value after discount">
              <Input type="number" min={0} value={form.freeShippingAbove} onChange={(e) => set("freeShippingAbove", numberInput(e.target.value))} />
            </Field>
            <Field label="Default low stock alert" hint="Used for new products">
              <Input type="number" min={0} value={form.lowStockDefault} onChange={(e) => set("lowStockDefault", numberInput(e.target.value))} />
            </Field>
          </div>
        </Card>

        <Card title="Numbering">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Online order prefix" hint={`Next looks like ${form.orderPrefix || "ORD"}-01041`}>
              <Input value={form.orderPrefix} onChange={(e) => set("orderPrefix", e.target.value.toUpperCase().replace(/\s/g, ""))} />
            </Field>
            <Field label="Shop invoice prefix" hint={`Next looks like ${form.invoicePrefix || "INV"}-00521`}>
              <Input value={form.invoicePrefix} onChange={(e) => set("invoicePrefix", e.target.value.toUpperCase().replace(/\s/g, ""))} />
            </Field>
          </div>
        </Card>

        <Card
          title="Delivery partners"
          actions={
            <Button variant="secondary" size="sm" onClick={() => set("deliveryPartners", [...partners, ""])}>
              <Plus className="h-3.5 w-3.5" /> Add partner
            </Button>
          }
        >
          <p className="-mt-1 mb-4 text-xs text-zinc-500">Shown when assigning a delivery. The first one is used by default.</p>
          <div className="space-y-2">
            {partners.map((partner, i) => (
              <div key={i} className="flex gap-2">
                <Input value={partner} onChange={(e) => setPartner(i, e.target.value)} placeholder="Partner name" />
                <Button variant="ghost" onClick={() => set("deliveryPartners", partners.filter((_, j) => j !== i))} aria-label="Remove partner">
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            ))}
            {partners.length === 0 && <p className="text-sm text-zinc-500">No partners yet.</p>}
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit">Save settings</Button>
        </div>
      </form>

      <Card title="Sample data" className="mt-10 border-red-200">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-sm text-zinc-600">
            This panel runs on sample data saved in this browser. Resetting restores the original products, stock, orders, customers, staff and settings. Every change made so far is lost.
          </p>
          <Button variant="danger" onClick={() => setResetOpen(true)}>
            <RotateCcw className="h-4 w-4" /> Reset sample data
          </Button>
        </div>
      </Card>

      <ConfirmModal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset sample data?"
        message="All products, stock, orders, staff and settings go back to the original sample data. This cannot be undone."
        confirmLabel="Reset everything"
        onConfirm={() => {
          resetDemoData();
          setResetOpen(false);
          notify({ ok: true }, "Sample data restored");
        }}
      />
    </>
  );
}
