"use client";

import { useState } from "react";
import { addTracking, updateDelivery } from "@/commerce/actions";
import { useCommerce } from "@/commerce/store";
import type { Order } from "@/commerce/types";
import { Button, Field, Input, Modal, Select, Textarea, useNotify } from "@/admin/ui";

/** Assign or edit the delivery partner, tracking number and agent. */
export function DeliveryModal({
  order,
  onClose,
}: {
  order: Order | null;
  onClose: () => void;
}) {
  if (!order) return null;
  return <DeliveryModalBody key={order.id} order={order} onClose={onClose} />;
}

function DeliveryModalBody({ order, onClose }: { order: Order; onClose: () => void }) {
  const state = useCommerce();
  const notify = useNotify();
  const partners = state.settings.deliveryPartners;
  const [form, setForm] = useState(() => ({
    partner: order.delivery?.partner ?? partners[0] ?? "",
    trackingNumber: order.delivery?.trackingNumber ?? "",
    agentName: order.delivery?.agentName ?? "",
    agentPhone: order.delivery?.agentPhone ?? "",
    expectedDate: order.delivery?.expectedDate ?? "",
  }));

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    if (notify(updateDelivery(order.id, form), "Delivery details saved")) onClose();
  };

  const partnerOptions =
    form.partner && !partners.includes(form.partner) ? [form.partner, ...partners] : partners;

  return (
    <Modal open={!!order} onClose={onClose} title={`Delivery for ${order?.orderNumber ?? ""}`}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Delivery partner" required>
            <Select value={form.partner} onChange={set("partner")}>
              {partnerOptions.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </Select>
          </Field>
          <Field label="Tracking number" hint="Leave empty to keep the generated number">
            <Input value={form.trackingNumber} onChange={set("trackingNumber")} />
          </Field>
          <Field label="Delivery agent name">
            <Input value={form.agentName} onChange={set("agentName")} />
          </Field>
          <Field label="Agent phone">
            <Input value={form.agentPhone} onChange={set("agentPhone")} inputMode="tel" />
          </Field>
          <Field label="Expected delivery date">
            <Input type="date" value={form.expectedDate} onChange={set("expectedDate")} />
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save delivery</Button>
        </div>
      </form>
    </Modal>
  );
}

/** Add a line to the tracking timeline the customer sees. */
export function TrackingModal({
  order,
  onClose,
}: {
  order: Order | null;
  onClose: () => void;
}) {
  if (!order) return null;
  return <TrackingModalBody key={order.id} order={order} onClose={onClose} />;
}

function TrackingModalBody({ order, onClose }: { order: Order; onClose: () => void }) {
  const notify = useNotify();
  const [form, setForm] = useState({ title: "", location: order.shippingAddress?.city ?? "", note: "" });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    if (notify(addTracking(order.id, form), "Tracking update added")) onClose();
  };

  return (
    <Modal open={!!order} onClose={onClose} title={`Tracking update for ${order?.orderNumber ?? ""}`}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="What happened" required hint='For example: "Reached Surat hub" or "Delivery attempted, customer not home"'>
          <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required />
        </Field>
        <Field label="Location">
          <Input value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} />
        </Field>
        <Field label="Note">
          <Textarea value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Add update</Button>
        </div>
      </form>
    </Modal>
  );
}
