"use client";

import { useParams, useRouter } from "next/navigation";
import { Bike, Printer } from "lucide-react";
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from "@/commerce/labels";
import { locationById } from "@/commerce/selectors";
import { useCommerce } from "@/commerce/store";
import { Badge, Button, Card, EmptyState, formatDate } from "@/admin/ui";
import { formatPrice } from "@/lib/utils";

const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 12mm; }
  .admin-shell aside, .admin-shell header { display: none !important; }
  .admin-shell, .admin-shell main { background: #fff !important; padding: 0 !important; max-width: none !important; }
  body { background: #fff !important; }
}
`;

export default function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const state = useCommerce();
  const order = state.orders.find((o) => o.id === id);

  if (!order) {
    return (
      <Card>
        <EmptyState title="Invoice not found" text="This order or bill does not exist." action={<Button variant="secondary" onClick={() => router.back()}>Go back</Button>} />
      </Card>
    );
  }

  const s = state.settings;
  const shop = order.channel === "SHOP" ? locationById(state, order.locationId) : undefined;
  const taxable = order.total - order.shipping - order.tax;
  const isShop = order.channel === "SHOP";

  return (
    <>
      <style>{PRINT_CSS}</style>
      <div className="mb-4 flex items-center justify-between print:hidden">
        <button type="button" onClick={() => router.back()} className="text-sm font-medium text-zinc-500 hover:text-zinc-900">
          ← Back
        </button>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print
        </Button>
      </div>

      <article className="mx-auto max-w-[210mm] rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-800 shadow-sm sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-col gap-6 border-b border-zinc-200 pb-6 sm:flex-row sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-950 text-lime-400 print:border print:border-zinc-900">
                <Bike className="h-5 w-5" />
              </div>
              <p className="text-xl font-bold text-zinc-950">{s.storeName}</p>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-zinc-500">
              {s.address}
              <br />
              {s.supportPhone} · {s.supportEmail}
              <br />
              GSTIN: <span className="font-medium text-zinc-700">{s.gstin}</span>
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Tax Invoice</p>
            <p className="mt-1 text-2xl font-bold text-zinc-950">{order.orderNumber}</p>
            <p className="mt-1 text-xs text-zinc-500">{formatDate(order.createdAt, true)}</p>
            <div className="mt-2 flex gap-1.5 sm:justify-end">
              <Badge tone={isShop ? "lime" : "blue"}>{isShop ? "Shop sale" : "Online order"}</Badge>
              {!isShop && <Badge tone={ORDER_STATUS[order.status].tone}>{ORDER_STATUS[order.status].label}</Badge>}
            </div>
          </div>
        </header>

        <section className="grid gap-6 border-b border-zinc-200 py-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Bill to</p>
            <p className="mt-1.5 font-semibold text-zinc-950">{order.customer.name}</p>
            {order.customer.phone && <p className="text-zinc-600">{order.customer.phone}</p>}
            {order.customer.email && <p className="text-zinc-600">{order.customer.email}</p>}
          </div>
          {order.shippingAddress ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Ship to</p>
              <p className="mt-1.5 font-semibold text-zinc-950">{order.shippingAddress.name}</p>
              <p className="text-zinc-600">{order.shippingAddress.line1}</p>
              <p className="text-zinc-600">
                {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}
              </p>
              <p className="text-zinc-600">{order.shippingAddress.phone}</p>
            </div>
          ) : shop ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Sold at</p>
              <p className="mt-1.5 font-semibold text-zinc-950">{shop.name}</p>
              <p className="text-zinc-600">{shop.address}, {shop.city}</p>
              <p className="text-zinc-600">{shop.phone}</p>
              <p className="mt-1 text-xs text-zinc-500">Billed by {order.createdBy}</p>
            </div>
          ) : null}
        </section>

        <table className="mt-6 w-full text-left">
          <thead>
            <tr className="border-b border-zinc-300 text-xs uppercase tracking-wide text-zinc-500">
              <th className="py-2 pr-2 font-semibold">#</th>
              <th className="py-2 pr-2 font-semibold">Item</th>
              <th className="py-2 pr-2 font-semibold">SKU</th>
              <th className="py-2 pr-2 text-right font-semibold">Qty</th>
              <th className="py-2 pr-2 text-right font-semibold">Rate</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, i) => (
              <tr key={`${item.productId}-${i}`} className="border-b border-zinc-100 align-top">
                <td className="py-2.5 pr-2 text-zinc-500">{i + 1}</td>
                <td className="py-2.5 pr-2 font-medium text-zinc-900">{item.name}</td>
                <td className="py-2.5 pr-2 text-zinc-500">{item.sku}</td>
                <td className="py-2.5 pr-2 text-right">{item.qty}</td>
                <td className="py-2.5 pr-2 text-right">{formatPrice(item.price)}</td>
                <td className="py-2.5 text-right font-medium">{formatPrice(item.price * item.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <section className="mt-6 flex flex-col gap-6 sm:flex-row sm:justify-between">
          <div className="text-xs text-zinc-600">
            <p className="font-semibold uppercase tracking-wide text-zinc-500">Payment</p>
            <p className="mt-1.5 text-sm text-zinc-900">{PAYMENT_METHOD[order.paymentMethod]}</p>
            <Badge tone={PAYMENT_STATUS[order.paymentStatus].tone} className="mt-1">{PAYMENT_STATUS[order.paymentStatus].label}</Badge>
            {order.couponCode && <p className="mt-2">Coupon used: <span className="font-medium">{order.couponCode}</span></p>}
            {order.notes && <p className="mt-2 max-w-xs">Note: {order.notes}</p>}
          </div>
          <dl className="w-full space-y-1.5 sm:w-72">
            <div className="flex justify-between"><dt className="text-zinc-500">Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between"><dt className="text-zinc-500">Discount</dt><dd>− {formatPrice(order.discount)}</dd></div>}
            {!isShop && <div className="flex justify-between"><dt className="text-zinc-500">Shipping</dt><dd>{order.shipping === 0 ? "Free" : formatPrice(order.shipping)}</dd></div>}
            <div className="flex justify-between border-t border-zinc-300 pt-2 text-base font-bold text-zinc-950"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
            <div className="flex justify-between pt-1 text-xs text-zinc-500"><dt>Taxable value</dt><dd>{formatPrice(taxable)}</dd></div>
            <div className="flex justify-between text-xs text-zinc-500"><dt>GST included</dt><dd>{formatPrice(order.tax)}</dd></div>
          </dl>
        </section>

        <footer className="mt-10 border-t border-zinc-200 pt-5 text-center text-xs text-zinc-500">
          <p className="font-semibold text-zinc-800">Thank you for riding with HM Cycle</p>
          <p className="mt-1">Prices include GST. This is a computer-generated invoice and needs no signature.</p>
        </footer>
      </article>
    </>
  );
}
