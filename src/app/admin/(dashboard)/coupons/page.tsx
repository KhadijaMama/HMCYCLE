"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCoupon, saveCoupon, type CouponInput } from "@/commerce/actions";
import type { Tone } from "@/commerce/labels";
import { useCommerce } from "@/commerce/store";
import type { Coupon, CouponType } from "@/commerce/types";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmModal,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  Table,
  Td,
  Th,
  formatDate,
  numberInput,
  useNotify,
} from "@/admin/ui";
import { formatPrice } from "@/lib/utils";

/** ISO timestamp → yyyy-mm-dd in local time, for date inputs. */
function toDateInput(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function couponValue(c: Pick<Coupon, "type" | "value" | "maxDiscount">) {
  if (c.type === "FLAT") return `${formatPrice(c.value)} off`;
  return c.maxDiscount !== null ? `${c.value}% up to ${formatPrice(c.maxDiscount)}` : `${c.value}% off`;
}

function couponState(c: Coupon, now: string): { label: string; tone: Tone } {
  if (!c.active) return { label: "Off", tone: "gray" };
  if (now > c.validTo) return { label: "Expired", tone: "red" };
  if (now < c.validFrom) return { label: "Scheduled", tone: "blue" };
  if (c.usageLimit !== null && c.used >= c.usageLimit) return { label: "Used up", tone: "amber" };
  return { label: "Live", tone: "green" };
}

type FormState = {
  code: string;
  description: string;
  type: CouponType;
  value: string;
  minOrder: string;
  maxDiscount: string;
  validFrom: string;
  validTo: string;
  usageLimit: string;
  active: boolean;
};

function emptyForm(): FormState {
  const today = toDateInput(new Date().toISOString());
  const month = toDateInput(new Date(Date.now() + 30 * 86_400_000).toISOString());
  return {
    code: "",
    description: "",
    type: "PERCENT",
    value: "",
    minOrder: "0",
    maxDiscount: "",
    validFrom: today,
    validTo: month,
    usageLimit: "",
    active: true,
  };
}

export default function CouponsPage() {
  const state = useCommerce();
  const notify = useNotify();
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [deleting, setDeleting] = useState<Coupon | null>(null);
  const now = new Date().toISOString();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return state.coupons;
    return state.coupons.filter((c) => c.code.toLowerCase().includes(q) || c.description.toLowerCase().includes(q));
  }, [state.coupons, query]);

  const toInput = (f: FormState): CouponInput => ({
    code: f.code,
    description: f.description.trim(),
    type: f.type,
    value: numberInput(f.value),
    minOrder: numberInput(f.minOrder),
    maxDiscount: f.type === "PERCENT" && f.maxDiscount.trim() ? numberInput(f.maxDiscount) : null,
    validFrom: f.validFrom ? new Date(`${f.validFrom}T00:00:00`).toISOString() : "",
    validTo: f.validTo ? new Date(`${f.validTo}T23:59:59.999`).toISOString() : "",
    usageLimit: f.usageLimit.trim() ? numberInput(f.usageLimit) : null,
    active: f.active,
  });

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm());
    setOpen(true);
  };

  const openEdit = (c: Coupon) => {
    setEditingId(c.id);
    setForm({
      code: c.code,
      description: c.description,
      type: c.type,
      value: String(c.value),
      minOrder: String(c.minOrder),
      maxDiscount: c.maxDiscount !== null ? String(c.maxDiscount) : "",
      validFrom: toDateInput(c.validFrom),
      validTo: toDateInput(c.validTo),
      usageLimit: c.usageLimit !== null ? String(c.usageLimit) : "",
      active: c.active,
    });
    setOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.validFrom || !form.validTo) {
      notify({ ok: false, error: "Choose start and end dates" }, "");
      return;
    }
    if (notify(saveCoupon(toInput(form), editingId ?? undefined), editingId ? "Coupon updated" : "Coupon added")) setOpen(false);
  };

  const toggleActive = (c: Coupon) => {
    const { id, used, ...rest } = c;
    void used;
    notify(saveCoupon({ ...rest, active: !c.active }, id), c.active ? `${c.code} turned off` : `${c.code} turned on`);
  };

  const confirmDelete = () => {
    if (deleting && notify(deleteCoupon(deleting.id), `${deleting.code} deleted`)) setDeleting(null);
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <>
      <PageHeader
        title="Coupons"
        subtitle="Discount codes customers can use at checkout."
        actions={<Button onClick={openNew}><Plus className="h-4 w-4" /> Add coupon</Button>}
      />

      <Card padded={false}>
        <div className="border-b border-zinc-100 p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search code or description" />
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="No coupons" action={<Button onClick={openNew}>Add coupon</Button>} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Discount</Th>
                <Th className="text-right">Min order</Th>
                <Th>Valid</Th>
                <Th className="text-right">Used</Th>
                <Th>Active</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const st = couponState(c, now);
                return (
                  <tr key={c.id} className="hover:bg-zinc-50">
                    <Td>
                      <p className="font-mono font-semibold text-zinc-900">{c.code}</p>
                      {c.description && <p className="text-xs text-zinc-500">{c.description}</p>}
                    </Td>
                    <Td className="whitespace-nowrap">{couponValue(c)}</Td>
                    <Td className="text-right">{c.minOrder > 0 ? formatPrice(c.minOrder) : "—"}</Td>
                    <Td className="whitespace-nowrap">
                      <p className="text-xs text-zinc-600">{formatDate(c.validFrom)} – {formatDate(c.validTo)}</p>
                      <Badge tone={st.tone} className="mt-0.5">{st.label}</Badge>
                    </Td>
                    <Td className="text-right whitespace-nowrap">{c.used} / {c.usageLimit ?? "∞"}</Td>
                    <Td>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={c.active}
                        aria-label={`Turn ${c.code} ${c.active ? "off" : "on"}`}
                        onClick={() => toggleActive(c)}
                        className={`relative h-5 w-9 rounded-full transition ${c.active ? "bg-zinc-900" : "bg-zinc-300"}`}
                      >
                        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${c.active ? "left-[18px]" : "left-0.5"}`} />
                      </button>
                    </Td>
                    <Td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openEdit(c)} aria-label={`Edit ${c.code}`}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => setDeleting(c)} aria-label={`Delete ${c.code}`}><Trash2 className="h-3.5 w-3.5 text-red-600" /></Button>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editingId ? "Edit coupon" : "Add coupon"}>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Code" required hint="Letters and numbers, no spaces">
              <Input value={form.code} onChange={(e) => set("code", e.target.value.toUpperCase())} required className="font-mono" />
            </Field>
            <Field label="Type">
              <Select value={form.type} onChange={(e) => set("type", e.target.value as CouponType)}>
                <option value="PERCENT">Percent off</option>
                <option value="FLAT">Flat amount off</option>
              </Select>
            </Field>
            <Field label={form.type === "PERCENT" ? "Discount %" : "Discount amount (₹)"} required>
              <Input type="number" min={1} value={form.value} onChange={(e) => set("value", e.target.value)} required />
            </Field>
            {form.type === "PERCENT" ? (
              <Field label="Maximum discount (₹)" hint="Leave empty for no limit">
                <Input type="number" min={0} value={form.maxDiscount} onChange={(e) => set("maxDiscount", e.target.value)} />
              </Field>
            ) : (
              <div className="hidden sm:block" />
            )}
            <Field label="Minimum order (₹)">
              <Input type="number" min={0} value={form.minOrder} onChange={(e) => set("minOrder", e.target.value)} />
            </Field>
            <Field label="Usage limit" hint="Leave empty for unlimited">
              <Input type="number" min={1} value={form.usageLimit} onChange={(e) => set("usageLimit", e.target.value)} />
            </Field>
            <Field label="Valid from" required>
              <Input type="date" value={form.validFrom} onChange={(e) => set("validFrom", e.target.value)} required />
            </Field>
            <Field label="Valid until" required>
              <Input type="date" value={form.validTo} onChange={(e) => set("validTo", e.target.value)} required />
            </Field>
          </div>
          <Field label="Description" hint="Shown to staff, and to customers when they apply the code">
            <Input value={form.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <Checkbox label="Active" checked={form.active} onChange={(v) => set("active", v)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save coupon" : "Add coupon"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete coupon"
        message={`Delete ${deleting?.code ?? ""}? Customers will no longer be able to use it. Past orders keep their discount.`}
      />
    </>
  );
}
