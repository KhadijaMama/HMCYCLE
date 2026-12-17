"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { savePaymentSettings } from "@/commerce/actions";
import { PAYMENT_STATUS } from "@/commerce/labels";
import { useCommerce } from "@/commerce/store";
import type { PaymentGateway, PaymentSettings } from "@/commerce/types";
import { GatewayCard, type EnvStatus } from "@/admin/components/payments/GatewayCard";
import { Badge, Button, Card, Checkbox, EmptyState, Field, Input, PageHeader, Table, Td, Th, formatDate, numberInput, useNotify } from "@/admin/ui";
import { fetchIntegrationStatus, useIntegrationStatus } from "@/components/checkout/payments";
import { formatPrice } from "@/lib/utils";

const noopSubscribe = () => () => {};

export default function PaymentsPage() {
  const state = useCommerce();
  return <PaymentsForm key={JSON.stringify(state.payments)} initial={state.payments} />;
}

function PaymentsForm({ initial }: { initial: PaymentSettings }) {
  const notify = useNotify();
  const state = useCommerce();
  const [form, setForm] = useState<PaymentSettings>(initial);
  const [refreshKey, setRefreshKey] = useState(0);
  const { raw } = useIntegrationStatus();
  const [fresh, setFresh] = useState<typeof raw>(null);
  const status = fresh ?? raw;
  const origin = useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  const setGateway = (next: PaymentGateway) =>
    setForm((f) => ({ ...f, gateways: f.gateways.map((g) => (g.key === next.key ? next : g)) }));

  const recheck = () => {
    setRefreshKey((k) => k + 1);
    void fetchIntegrationStatus(true).then((d) => setFresh(d));
  };

  const payments = useMemo(
    () =>
      state.orders
        .filter((o) => o.payment)
        .sort((a, b) => (b.payment?.paidAt ?? b.createdAt).localeCompare(a.payment?.paidAt ?? a.createdAt))
        .slice(0, 12),
    [state.orders],
  );

  const envFor = (key: PaymentGateway["key"]): EnvStatus => (status ? (status.status[key] ?? null) : null);

  return (
    <>
      <PageHeader
        title="Payment Gateways"
        subtitle="Choose how customers pay online: Razorpay, Stripe and PayPal. Secret keys are kept on the server, never here."
        actions={
          <>
            <Button type="button" variant="secondary" onClick={recheck}>
              <RefreshCw className="h-4 w-4" /> Re-check keys
            </Button>
            <Button type="button" variant="ghost" disabled={!dirty} onClick={() => setForm(initial)}>
              Discard
            </Button>
            <Button type="button" disabled={!dirty} onClick={() => notify(savePaymentSettings(form), "Payment settings saved")}>
              Save changes
            </Button>
          </>
        }
      />

      {dirty && <p className="mb-4 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-800">You have unsaved changes.</p>}

      <div className="space-y-6" key={refreshKey}>
        <Card
          title="Cash on delivery"
          actions={<Checkbox checked={form.codEnabled} onChange={(v) => setForm((f) => ({ ...f, codEnabled: v }))} label="Offer COD" />}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Maximum order total for COD (₹)" hint="COD is hidden above this amount. 0 = no limit.">
              <Input
                type="number"
                min={0}
                value={form.codMaxAmount}
                onChange={(e) => setForm((f) => ({ ...f, codMaxAmount: numberInput(e.target.value) }))}
              />
            </Field>
            <p className="self-end text-xs text-zinc-500">
              COD orders are marked paid automatically when the order is delivered.
            </p>
          </div>
        </Card>

        {[...form.gateways]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((g) => (
            <GatewayCard key={g.key} gateway={g} onChange={setGateway} env={envFor(g.key)} extras={status?.extras ?? null} origin={origin} />
          ))}

        <Card title="Recent online payments" padded={false}>
          {payments.length === 0 ? (
            <EmptyState title="No online payments yet" text="Payments made with Razorpay, Stripe or PayPal will appear here." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Gateway</Th>
                  <Th>Payment ID</Th>
                  <Th>Amount</Th>
                  <Th>Status</Th>
                  <Th>Paid at</Th>
                </tr>
              </thead>
              <tbody>
                {payments.map((o) => (
                  <tr key={o.id}>
                    <Td>
                      <Link href={`/admin/orders/${o.id}`} className="font-medium text-zinc-900 hover:underline">
                        {o.orderNumber}
                      </Link>
                      <p className="text-xs text-zinc-500">{o.customer.name}</p>
                    </Td>
                    <Td className="capitalize">{o.payment?.provider}</Td>
                    <Td>
                      <code className="text-xs">{o.payment?.providerPaymentId || "—"}</code>
                      {o.payment?.providerPaymentId.startsWith("sample_") && <Badge tone="amber" className="ml-2">Sample</Badge>}
                    </Td>
                    <Td>
                      {o.payment?.currency === "INR"
                        ? formatPrice(o.payment.amount)
                        : `${o.payment?.currency} ${o.payment?.amount.toFixed(2)}`}
                    </Td>
                    <Td>
                      <Badge tone={PAYMENT_STATUS[o.paymentStatus].tone}>{PAYMENT_STATUS[o.paymentStatus].label}</Badge>
                    </Td>
                    <Td>{o.payment?.paidAt ? formatDate(o.payment.paidAt, true) : "—"}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}
