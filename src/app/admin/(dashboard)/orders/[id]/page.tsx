"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { MapPin, Phone, Plus, Printer, Truck } from "lucide-react";
import { markOrderPaid, saveOrderNote, updateOrderStatus } from "@/commerce/actions";
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from "@/commerce/labels";
import { NEXT_STATUSES } from "@/commerce/ops";
import { floorLabel } from "@/commerce/selectors";
import { useCommerce } from "@/commerce/store";
import type { OrderStatus } from "@/commerce/types";
import { DeliveryModal, TrackingModal } from "@/admin/components/orders/DeliveryModals";
import { useStaffSession } from "@/admin/session";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Table,
  Td,
  Textarea,
  Th,
  formatDate,
  useNotify,
} from "@/admin/ui";
import { formatPrice } from "@/lib/utils";

const ACTION_LABEL: Record<OrderStatus, string> = {
  PLACED: "Mark placed",
  CONFIRMED: "Confirm order",
  PACKED: "Mark packed",
  SHIPPED: "Mark shipped",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Mark delivered",
  CANCELLED: "Cancel order",
  RETURNED: "Mark returned",
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const state = useCommerce();
  const { can } = useStaffSession();
  const notify = useNotify();
  const order = useMemo(() => state.orders.find((o) => o.id === id), [state.orders, id]);

  const [reasonFor, setReasonFor] = useState<OrderStatus | null>(null);
  const [reason, setReason] = useState("");
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [trackingOpen, setTrackingOpen] = useState(false);
  // Unsaved edits to the notes; null means "show what is saved".
  const [notesDraft, setNotesDraft] = useState<string | null>(null);

  if (!order) {
    return (
      <Card>
        <EmptyState
          title="Order not found"
          text="It may have been removed, or the link is wrong."
          action={<ButtonLink href="/admin/orders" variant="secondary">Back to orders</ButtonLink>}
        />
      </Card>
    );
  }
  const notes = notesDraft ?? order.notes;


  const canDeliver = can("deliveries");
  const next = NEXT_STATUSES[order.status];

  const changeStatus = (status: OrderStatus, note = "") =>
    notify(updateOrderStatus(order.id, status, note), `Order moved to ${ORDER_STATUS[status].label.toLowerCase()}`);

  const onStatusClick = (status: OrderStatus) => {
    if (status === "CANCELLED" || status === "RETURNED") {
      setReason("");
      setReasonFor(status);
    } else {
      changeStatus(status);
    }
  };

  const submitReason = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonFor) return;
    if (!reason.trim()) {
      notify({ ok: false, error: "Write a reason" }, "");
      return;
    }
    if (changeStatus(reasonFor, reason.trim())) setReasonFor(null);
  };

  const events = order.delivery?.events ?? [];
  const address = order.shippingAddress;

  return (
    <>
      <PageHeader
        back={{ href: order.channel === "ONLINE" ? "/admin/orders" : "/admin/sales", label: order.channel === "ONLINE" ? "Online orders" : "Shop sales" }}
        title={`Order ${order.orderNumber}`}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            Placed {formatDate(order.createdAt, true)}
            <Badge tone={ORDER_STATUS[order.status].tone}>{ORDER_STATUS[order.status].label}</Badge>
            <Badge tone={PAYMENT_STATUS[order.paymentStatus].tone}>Payment {PAYMENT_STATUS[order.paymentStatus].label.toLowerCase()}</Badge>
          </span>
        }
        actions={
          <>
            <Link
              href={`/admin/invoice/${order.id}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
            >
              <Printer className="h-4 w-4" /> Print invoice
            </Link>
            {next.map((status) => (
              <Button
                key={status}
                variant={status === "CANCELLED" ? "danger" : status === "RETURNED" ? "secondary" : "primary"}
                onClick={() => onStatusClick(status)}
              >
                {ACTION_LABEL[status]}
              </Button>
            ))}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Items" padded={false}>
            <Table>
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th className="text-right">Qty</Th>
                  <Th className="text-right">Price</Th>
                  <Th className="text-right">Total</Th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.productId}>
                    <Td>
                      <div className="flex items-start gap-3">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <div className="h-12 w-12 shrink-0 rounded-lg bg-zinc-100" />
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-zinc-900">{item.name}</p>
                          <p className="text-xs text-zinc-500">SKU {item.sku}</p>
                          {item.allocations.map((a) => (
                            <p key={a.floorId} className="text-xs text-zinc-500">
                              Picked from: {floorLabel(state, a.floorId)} ({a.qty})
                            </p>
                          ))}
                        </div>
                      </div>
                    </Td>
                    <Td className="text-right">{item.qty}</Td>
                    <Td className="text-right">{formatPrice(item.price)}</Td>
                    <Td className="text-right font-medium text-zinc-900">{formatPrice(item.price * item.qty)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <dl className="ml-auto max-w-xs space-y-1.5 p-5 text-sm">
              <div className="flex justify-between"><dt className="text-zinc-500">Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Discount{order.couponCode && ` (${order.couponCode})`}</dt>
                  <dd className="text-emerald-700">−{formatPrice(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between"><dt className="text-zinc-500">Shipping</dt><dd>{order.shipping === 0 ? "Free" : formatPrice(order.shipping)}</dd></div>
              <div className="flex justify-between border-t border-zinc-100 pt-1.5 text-base font-semibold"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
              <div className="flex justify-between text-xs text-zinc-500"><dt>GST included</dt><dd>{formatPrice(order.tax)}</dd></div>
            </dl>
          </Card>

          {order.channel === "ONLINE" && (
            <Card
              title="Tracking timeline"
              actions={
                canDeliver && !["CANCELLED", "RETURNED", "DELIVERED"].includes(order.status) ? (
                  <Button size="sm" variant="secondary" onClick={() => setTrackingOpen(true)}>
                    <Plus className="h-3.5 w-3.5" /> Add update
                  </Button>
                ) : undefined
              }
            >
              {events.length === 0 ? (
                <p className="text-sm text-zinc-500">No tracking updates yet.</p>
              ) : (
                <ol className="relative space-y-4 border-l border-zinc-200 pl-5">
                  {events.map((ev, i) => (
                    <li key={ev.id} className="relative">
                      <span className={`absolute -left-[26px] top-1 h-3 w-3 rounded-full ring-4 ring-white ${i === 0 ? "bg-lime-500" : "bg-zinc-300"}`} />
                      <p className="text-sm font-medium text-zinc-900">{ev.title}</p>
                      <p className="text-xs text-zinc-500">
                        {formatDate(ev.at, true)}
                        {ev.location && ` · ${ev.location}`}
                      </p>
                      {ev.note && <p className="mt-0.5 text-xs text-zinc-600">{ev.note}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          )}

          <Card title="Status history">
            <ul className="space-y-3">
              {[...order.statusHistory].reverse().map((h, i) => (
                <li key={`${h.status}-${h.at}-${i}`} className="flex flex-wrap items-start justify-between gap-2 text-sm">
                  <div>
                    <Badge tone={ORDER_STATUS[h.status].tone}>{ORDER_STATUS[h.status].label}</Badge>
                    {h.note && <p className="mt-1 text-xs text-zinc-600">{h.note}</p>}
                  </div>
                  <p className="text-xs text-zinc-500">{formatDate(h.at, true)} · {h.by}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <p className="font-medium text-zinc-900">
              {order.customerId ? (
                <Link href={`/admin/customers/${order.customerId}`} className="hover:underline">{order.customer.name}</Link>
              ) : (
                order.customer.name
              )}
              {!order.customerId && <span className="ml-2 text-xs font-normal text-zinc-500">Guest</span>}
            </p>
            {order.customer.email && <p className="text-sm text-zinc-600">{order.customer.email}</p>}
            {order.customer.phone && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-600"><Phone className="h-3.5 w-3.5" /> {order.customer.phone}</p>
            )}
            {address && (
              <div className="mt-4 border-t border-zinc-100 pt-4 text-sm text-zinc-700">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-500"><MapPin className="h-3.5 w-3.5" /> Ship to</p>
                <p className="font-medium">{address.name}</p>
                <p>{address.line1}</p>
                <p>{address.city}, {address.state} {address.pincode}</p>
                <p>{address.phone}</p>
              </div>
            )}
          </Card>

          <Card title="Payment">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-zinc-500">Method</dt><dd>{PAYMENT_METHOD[order.paymentMethod]}</dd></div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Status</dt>
                <dd><Badge tone={PAYMENT_STATUS[order.paymentStatus].tone}>{PAYMENT_STATUS[order.paymentStatus].label}</Badge></dd>
              </div>
            </dl>
            {order.payment && (
              <div className="mt-4 border-t border-zinc-100 pt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Online payment</p>
                <dl className="space-y-1.5 text-xs">
                  <div className="flex justify-between gap-3"><dt className="text-zinc-500">Gateway</dt><dd className="capitalize">{order.payment.provider}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-zinc-500">Gateway order</dt><dd className="break-all text-right font-mono">{order.payment.providerOrderId || "—"}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-zinc-500">Payment ID</dt><dd className="break-all text-right font-mono">{order.payment.providerPaymentId || "—"}</dd></div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500">Amount</dt>
                    <dd>{order.payment.currency} {order.payment.amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</dd>
                  </div>
                  <div className="flex justify-between gap-3"><dt className="text-zinc-500">Paid at</dt><dd>{order.payment.paidAt ? formatDate(order.payment.paidAt, true) : "Not paid yet"}</dd></div>
                </dl>
                {order.payment.providerPaymentId.startsWith("sample_") && (
                  <p className="mt-2 text-[11px] text-amber-700">Sample payment (gateway keys were not set). No real money was taken.</p>
                )}
              </div>
            )}
            {order.paymentStatus === "PENDING" && order.status !== "CANCELLED" && (
              <Button size="sm" variant="secondary" className="mt-4 w-full" onClick={() => notify(markOrderPaid(order.id), "Marked as paid")}>
                Mark as paid
              </Button>
            )}
          </Card>

          {order.channel === "ONLINE" && (
            <Card
              title="Delivery"
              actions={
                canDeliver && !["CANCELLED", "RETURNED"].includes(order.status) ? (
                  <Button size="sm" variant="secondary" onClick={() => setDeliveryOpen(true)}>
                    <Truck className="h-3.5 w-3.5" /> Edit
                  </Button>
                ) : undefined
              }
            >
              {order.delivery ? (
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2"><dt className="text-zinc-500">Partner</dt><dd className="text-right">{order.delivery.partner}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-zinc-500">Tracking no.</dt><dd className="text-right font-mono text-xs">{order.delivery.trackingNumber}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-zinc-500">Agent</dt><dd className="text-right">{order.delivery.agentName || "—"}{order.delivery.agentPhone && <span className="block text-xs text-zinc-500">{order.delivery.agentPhone}</span>}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-zinc-500">Expected</dt><dd className="text-right">{order.delivery.expectedDate ? formatDate(order.delivery.expectedDate) : "—"}</dd></div>
                </dl>
              ) : (
                <p className="text-sm text-zinc-500">No delivery assigned yet.</p>
              )}
            </Card>
          )}

          <Card title="Internal notes">
            <Textarea value={notes} onChange={(e) => setNotesDraft(e.target.value)} placeholder="Only staff can see these notes" rows={4} />
            <Button
              size="sm"
              className="mt-3"
              disabled={notes === order.notes}
              onClick={() => {
                if (notify(saveOrderNote(order.id, notes), "Note saved")) setNotesDraft(null);
              }}
            >
              Save note
            </Button>
          </Card>
        </div>
      </div>

      <Modal
        open={!!reasonFor}
        onClose={() => setReasonFor(null)}
        title={reasonFor === "RETURNED" ? "Mark order as returned" : "Cancel order"}
        size="sm"
      >
        <form onSubmit={submitReason} className="space-y-4">
          <p className="text-sm text-zinc-600">
            {reasonFor === "RETURNED"
              ? "The items will be added back to stock on the floors they were picked from."
              : "The items will be put back in stock on the floors they were picked from."}
            {order.paymentStatus === "PAID" && " The payment will be marked as refunded."}
          </p>
          <Field label="Reason" required>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReasonFor(null)}>Keep order</Button>
            <Button type="submit" variant="danger">
              {reasonFor === "RETURNED" ? "Mark returned" : "Cancel order"}
            </Button>
          </div>
        </form>
      </Modal>

      <DeliveryModal order={deliveryOpen ? order : null} onClose={() => setDeliveryOpen(false)} />
      <TrackingModal order={trackingOpen ? order : null} onClose={() => setTrackingOpen(false)} />
    </>
  );
}
