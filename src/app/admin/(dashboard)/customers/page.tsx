"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { adminSaveCustomer } from "@/commerce/actions";
import { isRevenue } from "@/commerce/selectors";
import { useCommerce } from "@/commerce/store";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Table,
  Td,
  Th,
  formatDate,
  useNotify,
} from "@/admin/ui";
import { formatPrice } from "@/lib/utils";

export default function CustomersPage() {
  const state = useCommerce();
  const notify = useNotify();
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });

  const rows = useMemo(() => {
    const stats = new Map<string, { count: number; spent: number; last: string }>();
    for (const o of state.orders) {
      if (!o.customerId) continue;
      const s = stats.get(o.customerId) ?? { count: 0, spent: 0, last: "" };
      s.count += 1;
      if (isRevenue(o)) s.spent += o.total;
      if (o.createdAt > s.last) s.last = o.createdAt;
      stats.set(o.customerId, s);
    }
    return state.customers.map((c) => ({ customer: c, ...(stats.get(c.id) ?? { count: 0, spent: 0, last: "" }) }));
  }, [state.customers, state.orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(({ customer: c }) =>
      [c.name, c.email, c.phone].some((v) => v.toLowerCase().includes(q)),
    );
  }, [rows, query]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (notify(adminSaveCustomer(form), "Customer added")) {
      setForm({ name: "", email: "", phone: "" });
      setAdding(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle={`${state.customers.length} registered customers`}
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Add customer
          </Button>
        }
      />

      <Card padded={false}>
        <div className="border-b border-zinc-100 p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, email or phone" />
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="No customers found" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Phone</Th>
                <Th className="text-right">Orders</Th>
                <Th className="text-right">Total spent</Th>
                <Th>Last order</Th>
                <Th>Joined</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ customer: c, count, spent, last }) => (
                <tr key={c.id} className="hover:bg-zinc-50">
                  <Td>
                    <Link href={`/admin/customers/${c.id}`} className="font-semibold text-zinc-900 hover:underline">{c.name}</Link>
                  </Td>
                  <Td>{c.email || "—"}</Td>
                  <Td>{c.phone}</Td>
                  <Td className="text-right">{count}</Td>
                  <Td className="text-right font-medium text-zinc-900">{formatPrice(spent)}</Td>
                  <Td className="whitespace-nowrap text-zinc-500">{last ? formatDate(last) : "—"}</Td>
                  <Td className="whitespace-nowrap text-zinc-500">{formatDate(c.createdAt)}</Td>
                  <Td>{c.blocked ? <Badge tone="red">Blocked</Badge> : <Badge tone="green">Active</Badge>}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add customer" size="sm">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Name" required>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
          </Field>
          <Field label="Phone" required>
            <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} inputMode="tel" required />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAdding(false)}>Cancel</Button>
            <Button type="submit">Add customer</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
