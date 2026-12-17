"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Mail, MapPin, Pencil, Phone } from "lucide-react";
import { adminSaveCustomer, setCustomerBlocked } from "@/commerce/actions";
import { ORDER_STATUS } from "@/commerce/labels";
import { customerOrders, isRevenue, itemCount } from "@/commerce/selectors";
import { useCommerce } from "@/commerce/store";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  ConfirmModal,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  StatCard,
  Table,
  Td,
  Th,
  formatDate,
  useNotify,
} from "@/admin/ui";
import { formatPrice } from "@/lib/utils";

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const state = useCommerce();
  const notify = useNotify();
  const customer = useMemo(() => state.customers.find((c) => c.id === id), [state.customers, id]);
  const orders = useMemo(() => customerOrders(state, id), [state, id]);
  const [editing, setEditing] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });

  if (!customer) {
    return (
      <Card>
        <EmptyState
          title="Customer not found"
          action={<ButtonLink href="/admin/customers" variant="secondary">Back to customers</ButtonLink>}
        />
      </Card>
    );
  }

  const counted = orders.filter(isRevenue);
  const spent = counted.reduce((sum, o) => sum + o.total, 0);
  const average = counted.length ? Math.round(spent / counted.length) : 0;

  const openEdit = () => {
    setForm({ name: customer.name, email: customer.email, phone: customer.phone });
    setEditing(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (notify(adminSaveCustomer(form, customer.id), "Customer updated")) setEditing(false);
  };

  const toggleBlock = () => {
    const next = !customer.blocked;
    if (notify(setCustomerBlocked(customer.id, next), next ? "Customer blocked" : "Customer unblocked")) setBlocking(false);
  };

  return (
    <>
      <PageHeader
        back={{ href: "/admin/customers", label: "Customers" }}
        title={customer.name}
        subtitle={
          <span className="flex items-center gap-2">
            Customer since {formatDate(customer.createdAt)}
            {customer.blocked ? <Badge tone="red">Blocked</Badge> : <Badge tone="green">Active</Badge>}
          </span>
        }
        actions={
          <>
            <Button variant="secondary" onClick={openEdit}><Pencil className="h-4 w-4" /> Edit</Button>
            <Button variant={customer.blocked ? "primary" : "danger"} onClick={() => setBlocking(true)}>
              {customer.blocked ? "Unblock" : "Block"}
            </Button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Orders" value={orders.length} hint={`${orders.length - counted.length} cancelled or returned`} />
        <StatCard label="Total spent" value={formatPrice(spent)} />
        <StatCard label="Average order" value={formatPrice(average)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card title="Contact">
            <div className="space-y-2 text-sm text-zinc-700">
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-zinc-400" /> {customer.email || "—"}</p>
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-zinc-400" /> {customer.phone}</p>
            </div>
          </Card>
          <Card title="Saved addresses">
            {customer.addresses.length === 0 ? (
              <p className="text-sm text-zinc-500">No saved addresses.</p>
            ) : (
              <ul className="space-y-4">
                {customer.addresses.map((a) => (
                  <li key={a.id} className="text-sm text-zinc-700">
                    <p className="flex items-center gap-2 font-medium text-zinc-900">
                      <MapPin className="h-3.5 w-3.5 text-zinc-400" /> {a.label}
                      {a.isDefault && <Badge tone="lime">Default</Badge>}
                    </p>
                    <p>{a.name} · {a.phone}</p>
                    <p>{a.line1}</p>
                    <p>{a.city}, {a.state} {a.pincode}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card title="Order history" padded={false} className="lg:col-span-2">
          {orders.length === 0 ? (
            <EmptyState title="No orders yet" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Date</Th>
                  <Th>Channel</Th>
                  <Th className="text-right">Items</Th>
                  <Th className="text-right">Total</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50">
                    <Td>
                      {o.channel === "ONLINE" ? (
                        <Link href={`/admin/orders/${o.id}`} className="font-semibold text-zinc-900 hover:underline">{o.orderNumber}</Link>
                      ) : (
                        <Link href={`/admin/invoice/${o.id}`} target="_blank" className="font-semibold text-zinc-900 hover:underline">{o.orderNumber}</Link>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-zinc-500">{formatDate(o.createdAt)}</Td>
                    <Td><Badge tone={o.channel === "ONLINE" ? "blue" : "lime"}>{o.channel === "ONLINE" ? "Online" : "Shop"}</Badge></Td>
                    <Td className="text-right">{itemCount(o)}</Td>
                    <Td className="text-right font-medium text-zinc-900">{formatPrice(o.total)}</Td>
                    <Td><Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit customer" size="sm">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Name" required>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
          </Field>
          <Field label="Phone" required>
            <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} required />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={blocking}
        onClose={() => setBlocking(false)}
        onConfirm={toggleBlock}
        title={customer.blocked ? "Unblock customer" : "Block customer"}
        message={
          customer.blocked
            ? `${customer.name} will be able to sign in and place orders again.`
            : `${customer.name} will be signed out and will not be able to sign in or place orders.`
        }
        confirmLabel={customer.blocked ? "Unblock" : "Block"}
        danger={!customer.blocked}
      />
    </>
  );
}
