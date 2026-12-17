"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { placeOrder } from "@/commerce/actions";
import type { Order } from "@/commerce/types";
import {
  availablePaymentOptions,
  codLimitNote,
  startPayment,
  useIntegrationStatus,
  type CheckoutMethod,
  type PaymentOption,
} from "@/components/checkout/payments";
import { couponDiscount, onlineStock, shippingFor } from "@/commerce/ops";
import { useCustomer } from "@/components/account/useCustomer";
import { inputClass } from "@/components/account/styles";
import { useCart } from "@/context/CartContext";
import { cn, formatPrice } from "@/lib/utils";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();
  const { customer, state } = useCustomer();
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponError, setCouponError] = useState("");
  const [addressId, setAddressId] = useState<string>("new");
  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [method, setMethod] = useState<CheckoutMethod | null>(null);
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null);
  const [paying, setPaying] = useState(false);
  const submitting = useRef(false);
  const { loading: statusLoading, server } = useIntegrationStatus();

  // Prefill once from the signed-in customer and their default address.
  const [prefilledFor, setPrefilledFor] = useState<string | null>(null);
  if (customer && prefilledFor !== customer.id) {
    setPrefilledFor(customer.id);
    const preferred = customer.addresses.find((a) => a.isDefault) ?? customer.addresses[0];
    setForm((f) => ({
      ...f,
      customerName: f.customerName || customer.name,
      customerEmail: f.customerEmail || customer.email,
      customerPhone: f.customerPhone || customer.phone,
      ...(preferred && !f.address
        ? { address: preferred.line1, city: preferred.city, state: preferred.state, pincode: preferred.pincode }
        : {}),
    }));
    if (preferred) setAddressId(preferred.id);
  }

  // The applied coupon is re-checked against the current cart on every render.
  const couponCheck = couponCode ? couponDiscount(state, couponCode, subtotal) : null;
  const coupon = couponCheck?.ok ? couponCheck.data : null;
  const couponProblem = couponCheck && !couponCheck.ok ? couponCheck.error : "";

  const discount = coupon?.discount ?? 0;
  const shipping = shippingFor(state, subtotal - discount);
  const total = subtotal - discount + shipping;
  const freeShippingGap = state.settings.freeShippingAbove - (subtotal - discount);

  const options = statusLoading ? [] : availablePaymentOptions(state, total, server);
  // Keep the customer's choice if it is still offered, otherwise the first option.
  const selected: PaymentOption | null = options.find((o) => o.method === method) ?? options[0] ?? null;
  const codLimit = codLimitNote(state, total);

  const stockProblems = useMemo(
    () =>
      items
        .map((item) => ({ item, available: onlineStock(state, item.productId) }))
        .filter(({ item, available }) => available < item.quantity),
    [items, state],
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const chooseAddress = (id: string) => {
    setAddressId(id);
    const a = customer?.addresses.find((x) => x.id === id);
    if (a) setForm((f) => ({ ...f, address: a.line1, city: a.city, state: a.state, pincode: a.pincode, customerPhone: a.phone || f.customerPhone }));
    else setForm((f) => ({ ...f, address: "", city: "", state: "", pincode: "" }));
  };

  const applyCoupon = () => {
    setCouponError("");
    const r = couponDiscount(state, couponInput, subtotal);
    if (r.ok) {
      setCouponCode(r.data.code);
      setCouponInput("");
    } else setCouponError(r.error);
  };

  const goToSuccess = (order: Order) =>
    router.push(`/order-success?order=${encodeURIComponent(order.orderNumber)}&id=${order.id}`);

  const pay = (order: Order, option: PaymentOption) => {
    if (!option.gateway) return;
    setPaying(true);
    setError("");
    void startPayment(order, option.gateway, option.simulated, {
      onSuccess: (paid) => {
        setPaying(false);
        goToSuccess(paid);
      },
      onCancel: () => {
        setPaying(false);
        if (customer) router.push(`/account/orders/${order.id}?payment=cancelled`);
        else setError("Payment was not completed. Your order is saved; you can try again below.");
      },
      onError: (message) => {
        setPaying(false);
        setError(message);
      },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    setError("");
    if (!/^\d{10}$/.test(form.customerPhone.trim())) return setError("Enter a 10 digit mobile number");
    if (!/^\d{6}$/.test(form.pincode.trim())) return setError("Enter a 6 digit pincode");
    if (!selected) return setError("Choose a payment method");
    submitting.current = true;
    setPlacing(true);
    const result = placeOrder({
      customer: { name: form.customerName.trim(), email: form.customerEmail.trim().toLowerCase(), phone: form.customerPhone.trim() },
      address: {
        name: form.customerName.trim(),
        phone: form.customerPhone.trim(),
        line1: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
      },
      items: items.map((i) => ({ productId: i.productId, qty: i.quantity })),
      couponCode: coupon?.code ?? "",
      paymentMethod: selected.method,
    });
    setPlacing(false);
    if (!result.ok) {
      submitting.current = false;
      return setError(result.error);
    }
    clearCart();
    if (selected.method === "COD") return goToSuccess(result.data);
    setPendingOrder(result.data);
    pay(result.data, selected);
  };

  // The cart is cleared once the order is placed; keep showing the retry panel.
  if (pendingOrder) {
    const option = options.find((o) => o.method === pendingOrder.paymentMethod) ?? null;
    return (
      <div className="mx-auto max-w-xl px-5 pb-24 pt-8 text-center sm:pt-12">
        <p className="text-xs uppercase tracking-[0.35em] text-accent">Order {pendingOrder.orderNumber}</p>
        <h1 className="mt-3 text-3xl font-semibold text-white">{paying ? "Waiting for payment…" : "Complete your payment"}</h1>
        <p className="mt-3 text-sm text-white/60">
          Your order is saved and the items are reserved. Pay {formatPrice(pendingOrder.total)} to confirm it.
        </p>
        {error && <p className="mt-5 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {option && (
            <button
              type="button"
              disabled={paying}
              onClick={() => pay(pendingOrder, option)}
              className="rounded-full bg-accent px-8 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-black disabled:opacity-60"
            >
              {paying ? "Opening payment…" : "Try payment again"}
            </button>
          )}
          <Link
            href={customer ? `/account/orders/${pendingOrder.id}` : `/track-order?order=${encodeURIComponent(pendingOrder.orderNumber)}`}
            className="rounded-full border border-white/20 px-8 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-white"
          >
            View order
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-5 pb-24 pt-8 sm:pt-12 text-center">
        <h1 className="text-2xl font-semibold text-white">No items to checkout</h1>
        <Link href="/collections/all-bicycles" className="mt-4 inline-block text-accent hover:underline">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-8 sm:pt-12 lg:px-8">
      <p className="text-xs uppercase tracking-[0.35em] text-accent">Checkout</p>
      <h1 className="mt-3 text-4xl font-semibold text-white">CONFIRMATION</h1>
      {!customer && (
        <p className="mt-4 text-sm text-white/55">
          Have an account?{" "}
          <Link href="/account" className="text-accent hover:underline">Sign in</Link> to use saved addresses and see this order in your history.
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-10 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-3xl border border-white/10 bg-surface p-6">
            <h2 className="mb-4 text-lg font-semibold text-white">Contact</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <input required name="customerName" placeholder="Full Name" value={form.customerName} onChange={handleChange} className={inputClass} />
              <input required type="email" name="customerEmail" placeholder="Email Address" value={form.customerEmail} onChange={handleChange} className={inputClass} />
              <input required name="customerPhone" inputMode="numeric" placeholder="Mobile Number (10 digits)" value={form.customerPhone} onChange={handleChange} className={`${inputClass} sm:col-span-2`} />
            </div>
          </section>

          <section className="rounded-3xl border border-white/10 bg-surface p-6">
            <h2 className="mb-4 text-lg font-semibold text-white">Delivery</h2>
            {customer && customer.addresses.length > 0 && (
              <div className="mb-4 grid gap-2 sm:grid-cols-2">
                {customer.addresses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => chooseAddress(a.id)}
                    className={cn(
                      "rounded-2xl border p-4 text-left text-sm",
                      addressId === a.id ? "border-accent bg-accent-dim" : "border-white/10 hover:border-white/30",
                    )}
                  >
                    <p className="font-semibold text-white">{a.label}</p>
                    <p className="mt-1 line-clamp-2 text-white/60">{a.line1}, {a.city} {a.pincode}</p>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => chooseAddress("new")}
                  className={cn("rounded-2xl border p-4 text-left text-sm", addressId === "new" ? "border-accent bg-accent-dim" : "border-dashed border-white/15 text-white/60")}
                >
                  + Use a new address
                </button>
              </div>
            )}
            <div className="grid gap-4">
              <textarea required name="address" placeholder="Street Address" rows={3} value={form.address} onChange={handleChange} className={inputClass} />
              <div className="grid gap-4 sm:grid-cols-3">
                <input required name="city" placeholder="City" value={form.city} onChange={handleChange} className={inputClass} />
                <input required name="state" placeholder="State" value={form.state} onChange={handleChange} className={inputClass} />
                <input required name="pincode" inputMode="numeric" placeholder="Pincode" value={form.pincode} onChange={handleChange} className={inputClass} />
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-white/10 bg-surface p-6">
            <h2 className="mb-4 text-lg font-semibold text-white">Payment</h2>
            {statusLoading ? (
              <p className="text-sm text-white/50">Loading payment options…</p>
            ) : options.length === 0 ? (
              <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">
                No payment method is available for this order. Please contact us to complete your purchase.
              </p>
            ) : (
              <div className="space-y-3">
                {options.map((option) => (
                  <label
                    key={option.method}
                    className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 p-4 has-[:checked]:border-accent has-[:checked]:bg-accent-dim"
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={option.method}
                      checked={selected?.method === option.method}
                      onChange={() => setMethod(option.method)}
                      className="mt-1 accent-[#c8ff00]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-white">{option.label}</span>
                        {option.simulated && (
                          <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                            Sample
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs text-white/55">{option.description}</span>
                      <span className="mt-2 block text-[11px] font-medium uppercase tracking-wider text-white/40">{option.badge}</span>
                    </span>
                  </label>
                ))}
                {selected?.simulated && (
                  <p className="text-xs text-white/40">
                    Sample mode: the gateway keys are not set on the server yet, so this payment is simulated and the order is marked paid.
                  </p>
                )}
                {codLimit > 0 && (
                  <p className="text-xs text-white/40">Cash on delivery is available on orders up to {formatPrice(codLimit)}.</p>
                )}
                <p className="flex items-center gap-2 pt-1 text-xs text-white/50">
                  <ShieldCheck className="h-4 w-4 text-accent" /> Secure payment. We never see or store your card details.
                </p>
              </div>
            )}
          </section>
        </div>

        <div className="h-fit rounded-3xl border border-white/10 bg-surface p-6">
          <h2 className="text-lg font-semibold text-white">Order Summary</h2>
          <ul className="mt-4 space-y-3 border-b border-white/10 pb-4 text-sm text-white/60">
            {items.map((item) => {
              const problem = stockProblems.find((p) => p.item.productId === item.productId);
              return (
                <li key={item.productId}>
                  <div className="flex justify-between gap-2">
                    <span className="line-clamp-1">{item.name} × {item.quantity}</span>
                    <span className="shrink-0 font-medium text-white">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                  {problem && (
                    <p className="mt-1 text-xs text-red-300">
                      {problem.available === 0 ? "Out of stock" : `Only ${problem.available} left`}. Please update your cart.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-4">
            {coupon ? (
              <div className="flex items-center justify-between rounded-xl border border-accent/40 bg-accent-dim px-4 py-3 text-sm">
                <span className="font-semibold text-accent">{coupon.code} applied</span>
                <button type="button" onClick={() => setCouponCode("")} className="text-xs text-white/60 hover:text-white">Remove</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyCoupon();
                    }
                  }}
                  placeholder="Coupon code"
                  className={cn(inputClass, "py-2.5 uppercase")}
                />
                <button type="button" onClick={applyCoupon} disabled={!couponInput.trim()} className="rounded-xl border border-white/20 px-4 text-xs font-semibold uppercase tracking-wider text-white disabled:opacity-40">
                  Apply
                </button>
              </div>
            )}
            {(couponError || couponProblem) && (
              <p className="mt-2 text-xs text-red-300">
                {couponError || `${couponCode} no longer applies: ${couponProblem}`}
              </p>
            )}
          </div>

          <div className="mt-4 space-y-2 text-sm text-white/60">
            <div className="flex justify-between"><span>Subtotal</span><span className="text-white">{formatPrice(subtotal)}</span></div>
            {discount > 0 && (
              <div className="flex justify-between"><span>Discount</span><span className="text-accent">−{formatPrice(discount)}</span></div>
            )}
            <div className="flex justify-between"><span>Shipping</span><span className="text-white">{shipping === 0 ? "Free" : formatPrice(shipping)}</span></div>
            {shipping > 0 && freeShippingGap > 0 && (
              <p className="text-xs text-white/40">Add {formatPrice(freeShippingGap)} more for free shipping</p>
            )}
            <div className="flex justify-between border-t border-white/10 pt-2 text-base font-semibold text-white"><span>Total</span><span>{formatPrice(total)}</span></div>
          </div>

          {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

          <button
            type="submit"
            disabled={placing || paying || stockProblems.length > 0 || !selected}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-black disabled:opacity-60"
          >
            {selected && selected.method !== "COD" && <Lock className="h-3.5 w-3.5" />}
            {placing
              ? "Placing order…"
              : selected && selected.method !== "COD"
                ? `Pay ${formatPrice(total)}`
                : "Place order"}
          </button>
        </div>
      </form>
    </div>
  );
}
