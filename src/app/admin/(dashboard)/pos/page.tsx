"use client";

import { useMemo, useRef, useState } from "react";
import { CheckCircle2, Minus, Plus, Printer, Search, Trash2, UserRound } from "lucide-react";
import { createShopSale } from "@/commerce/actions";
import { useCommerce } from "@/commerce/store";
import type { Customer, PaymentMethod } from "@/commerce/types";
import { useStaffSession } from "@/admin/session";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
  numberInput,
  useNotify,
} from "@/admin/ui";
import { cn, formatPrice } from "@/lib/utils";

type BillLine = {
  key: string;
  productId: string;
  floorId: string;
  qty: number;
  price: number;
};

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Card" },
];

export default function PosPage() {
  const state = useCommerce();
  const { locationIds } = useStaffSession();
  const notify = useNotify();
  const searchRef = useRef<HTMLInputElement>(null);

  const shops = useMemo(
    () => state.locations.filter((l) => l.type === "SHOP" && l.active && locationIds.includes(l.id)),
    [state.locations, locationIds],
  );

  const [shopChoice, setShopChoice] = useState("");
  const shopId = shops.some((s) => s.id === shopChoice) ? shopChoice : (shops[0]?.id ?? "");
  const [floorFilter, setFloorFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("ALL");

  const [lines, setLines] = useState<BillLine[]>([]);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerQuery, setCustomerQuery] = useState("");
  const [discountMode, setDiscountMode] = useState<"AMOUNT" | "PERCENT">("AMOUNT");
  const [discountValue, setDiscountValue] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [notes, setNotes] = useState("");
  const [floorPicker, setFloorPicker] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; number: string; total: number } | null>(null);

  const shopFloors = useMemo(
    () => state.floors.filter((f) => f.locationId === shopId && f.active),
    [state.floors, shopId],
  );
  const activeFloorIds = useMemo(
    () => (floorFilter === "ALL" || !shopFloors.some((f) => f.id === floorFilter) ? shopFloors.map((f) => f.id) : [floorFilter]),
    [floorFilter, shopFloors],
  );

  /** qty per product per floor for this shop */
  const floorStock = useMemo(() => {
    const map = new Map<string, Map<string, number>>();
    const ids = new Set(shopFloors.map((f) => f.id));
    for (const s of state.stock) {
      if (!ids.has(s.floorId) || s.qty <= 0) continue;
      const inner = map.get(s.productId) ?? new Map<string, number>();
      inner.set(s.floorId, s.qty);
      map.set(s.productId, inner);
    }
    return map;
  }, [state.stock, shopFloors]);

  const inBill = (productId: string, floorId: string) =>
    lines.filter((l) => l.productId === productId && l.floorId === floorId).reduce((s, l) => s + l.qty, 0);

  const products = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.products
      .filter((p) => p.status === "ACTIVE")
      .filter((p) => categoryId === "ALL" || p.categoryId === categoryId || state.categories.find((c) => c.id === p.categoryId)?.parentId === categoryId)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.barcode.includes(q))
      .map((p) => ({ product: p, qty: activeFloorIds.reduce((sum, id) => sum + (floorStock.get(p.id)?.get(id) ?? 0), 0) }))
      .sort((a, b) => Number(b.qty > 0) - Number(a.qty > 0) || a.product.name.localeCompare(b.product.name));
  }, [state.products, state.categories, query, categoryId, activeFloorIds, floorStock]);

  const topCategories = useMemo(
    () => state.categories.filter((c) => c.active && !c.parentId).sort((a, b) => a.sortOrder - b.sortOrder),
    [state.categories],
  );

  const addToBill = (productId: string, floorId: string) => {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;
    const have = floorStock.get(productId)?.get(floorId) ?? 0;
    if (inBill(productId, floorId) >= have) {
      notify({ ok: false, error: `No more "${product.name}" left on this floor` }, "");
      return;
    }
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === productId && l.floorId === floorId);
      if (existing) return prev.map((l) => (l === existing ? { ...l, qty: l.qty + 1 } : l));
      return [...prev, { key: `${productId}|${floorId}`, productId, floorId, qty: 1, price: product.price }];
    });
  };

  const pickProduct = (productId: string) => {
    const floorsWithStock = activeFloorIds.filter(
      (id) => (floorStock.get(productId)?.get(id) ?? 0) - inBill(productId, id) > 0,
    );
    if (floorsWithStock.length === 0) {
      notify({ ok: false, error: "No stock left for this product here" }, "");
      return;
    }
    if (floorsWithStock.length === 1) addToBill(productId, floorsWithStock[0]);
    else setFloorPicker(productId);
  };

  const onSearchEnter = () => {
    const q = query.trim().toLowerCase();
    if (!q) return;
    const exact = state.products.find((p) => p.status === "ACTIVE" && (p.sku.toLowerCase() === q || p.barcode === q));
    const match = exact ?? (products.length === 1 ? products[0].product : undefined);
    if (match) {
      pickProduct(match.id);
      setQuery("");
    }
  };

  const updateLine = (key: string, patch: Partial<BillLine>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const rawDiscount = numberInput(discountValue);
  const discount = Math.min(
    subtotal,
    Math.max(0, Math.round(discountMode === "PERCENT" ? (subtotal * Math.min(rawDiscount, 100)) / 100 : rawDiscount)),
  );
  const total = subtotal - discount;
  const gst = Math.round(
    lines.reduce((sum, l) => {
      const rate = state.products.find((p) => p.id === l.productId)?.taxRate ?? 12;
      return sum + (l.price * l.qty * rate) / (100 + rate);
    }, 0) * (subtotal > 0 ? 1 - discount / subtotal : 1),
  );

  const customerMatches = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    if (q.length < 2) return [] as Customer[];
    return state.customers
      .filter((c) => !c.blocked && (c.name.toLowerCase().includes(q) || c.phone.includes(q)))
      .slice(0, 5);
  }, [customerQuery, state.customers]);

  const attachCustomer = (c: Customer) => {
    setCustomerId(c.id);
    setCustomerName(c.name);
    setCustomerPhone(c.phone);
    setCustomerEmail(c.email);
    setCustomerQuery("");
  };

  const clearCustomer = () => {
    setCustomerId(null);
    setCustomerName("Walk-in Customer");
    setCustomerPhone("");
    setCustomerEmail("");
  };

  const resetBill = () => {
    setLines([]);
    clearCustomer();
    setDiscountValue("");
    setDiscountMode("AMOUNT");
    setPaymentMethod("CASH");
    setNotes("");
    setDone(null);
    searchRef.current?.focus();
  };

  const completeSale = () => {
    if (lines.some((l) => !(l.price > 0))) {
      notify({ ok: false, error: "Every line needs a price above 0" }, "");
      return;
    }
    const result = createShopSale({
      locationId: shopId,
      items: lines.map((l) => ({ productId: l.productId, floorId: l.floorId, qty: l.qty, price: l.price })),
      customer: { name: customerName.trim() || "Walk-in Customer", email: customerEmail.trim(), phone: customerPhone.trim() },
      customerId,
      discount,
      paymentMethod,
      notes: notes.trim(),
    });
    if (notify(result, "Sale completed") && result.ok) {
      setDone({ id: result.data.id, number: result.data.orderNumber, total: result.data.total });
    }
  };

  const floorName = (id: string) => state.floors.find((f) => f.id === id)?.name ?? "";

  if (shops.length === 0) {
    return (
      <>
        <PageHeader title="Shop Billing (POS)" />
        <Card>
          <EmptyState
            title="No shop available"
            text="You are not assigned to any active shop. Ask a super admin to assign you a shop, or add a shop under Warehouses & Floors."
          />
        </Card>
      </>
    );
  }

  const pickerProduct = state.products.find((p) => p.id === floorPicker);

  return (
    <>
      <PageHeader
        title="Shop Billing (POS)"
        subtitle="Bill walk-in customers. Stock is taken from the chosen floor as soon as the sale is completed."
        actions={
          <div className="flex flex-wrap gap-2">
            <Select
              aria-label="Shop"
              value={shopId}
              onChange={(e) => {
                setShopChoice(e.target.value);
                setFloorFilter("ALL");
                setLines([]);
              }}
              className="w-auto min-w-44"
            >
              {shops.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
            <Select aria-label="Floor" value={floorFilter} onChange={(e) => setFloorFilter(e.target.value)} className="w-auto min-w-44">
              <option value="ALL">All floors</option>
              {shopFloors.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </Select>
          </div>
        }
      />

      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_380px]">
        {/* Products */}
        <div className="min-w-0 space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              ref={searchRef}
              autoFocus
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onSearchEnter();
                }
              }}
              placeholder="Search name, SKU or scan barcode, then press Enter"
              className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[{ id: "ALL", name: "All" }, ...topCategories].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryId(c.id)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition",
                  categoryId === c.id ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400",
                )}
              >
                {c.name}
              </button>
            ))}
          </div>

          {products.length === 0 ? (
            <Card><EmptyState title="No products found" text="Try a different search or category." /></Card>
          ) : (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
              {products.map(({ product, qty }) => {
                const left = activeFloorIds.reduce((sum, id) => sum + (floorStock.get(product.id)?.get(id) ?? 0) - inBill(product.id, id), 0);
                const disabled = left <= 0;
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => pickProduct(product.id)}
                    className={cn(
                      "flex flex-col overflow-hidden rounded-xl border bg-white text-left shadow-sm transition",
                      disabled ? "cursor-not-allowed opacity-50" : "border-zinc-200 hover:border-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10",
                    )}
                  >
                    <div className="aspect-[4/3] w-full bg-zinc-100">
                      {product.images[0] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <p className="line-clamp-2 text-xs font-semibold text-zinc-900">{product.name}</p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">{product.sku}</p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                        <span className="text-sm font-bold">{formatPrice(product.price)}</span>
                        <Badge tone={qty === 0 ? "red" : qty <= product.lowStockThreshold ? "amber" : "green"}>
                          {qty === 0 ? "Out" : `${left} left`}
                        </Badge>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bill */}
        <div className="md:sticky md:top-20 md:self-start">
          <Card title={`Bill · ${shops.find((s) => s.id === shopId)?.name ?? ""}`} padded={false}
            actions={lines.length > 0 && <Button variant="ghost" size="sm" onClick={() => setLines([])}>Clear</Button>}>
            <div className="max-h-[38vh] overflow-y-auto">
              {lines.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-zinc-500">Tap a product or scan a barcode to add it.</p>
              ) : (
                <ul className="divide-y divide-zinc-100">
                  {lines.map((line) => {
                    const product = state.products.find((p) => p.id === line.productId);
                    const max = floorStock.get(line.productId)?.get(line.floorId) ?? 0;
                    return (
                      <li key={line.key} className="px-5 py-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-zinc-900">{product?.name}</p>
                            <p className="truncate text-xs text-zinc-500">{floorName(line.floorId)} · {max} on floor</p>
                          </div>
                          <button type="button" onClick={() => setLines((p) => p.filter((l) => l.key !== line.key))} className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove line">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex items-center rounded-lg border border-zinc-200">
                            <button type="button" className="p-1.5 text-zinc-600 hover:bg-zinc-100 disabled:opacity-40" disabled={line.qty <= 1} onClick={() => updateLine(line.key, { qty: line.qty - 1 })} aria-label="Decrease quantity">
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              aria-label="Quantity"
                              value={line.qty}
                              onChange={(e) => {
                                const n = Math.floor(numberInput(e.target.value));
                                updateLine(line.key, { qty: Math.min(Math.max(1, n), max) });
                              }}
                              className="w-10 border-x border-zinc-200 py-1 text-center text-sm outline-none"
                            />
                            <button type="button" className="p-1.5 text-zinc-600 hover:bg-zinc-100 disabled:opacity-40" disabled={line.qty >= max} onClick={() => updateLine(line.key, { qty: line.qty + 1 })} aria-label="Increase quantity">
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-xs text-zinc-400">×</span>
                          <input
                            aria-label="Unit price"
                            type="number"
                            min={0}
                            value={line.price}
                            onChange={(e) => updateLine(line.key, { price: Math.max(0, numberInput(e.target.value)) })}
                            className="w-24 rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-900"
                          />
                          <span className="ml-auto text-sm font-semibold">{formatPrice(line.price * line.qty)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="space-y-4 border-t border-zinc-100 px-5 py-4">
              {/* Customer */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-700">Customer</span>
                  {customerId && <button type="button" onClick={clearCustomer} className="text-xs text-zinc-500 hover:text-zinc-900">Remove</button>}
                </div>
                {customerId ? (
                  <div className="flex items-center gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-sm">
                    <UserRound className="h-4 w-4 text-zinc-400" />
                    <span className="font-medium">{customerName}</span>
                    <span className="text-zinc-500">{customerPhone}</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <Input value={customerQuery} onChange={(e) => setCustomerQuery(e.target.value)} placeholder="Find saved customer by name or phone" />
                      {customerMatches.length > 0 && (
                        <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg">
                          {customerMatches.map((c) => (
                            <li key={c.id}>
                              <button type="button" onClick={() => attachCustomer(c)} className="flex w-full justify-between px-3 py-2 text-left text-sm hover:bg-zinc-50">
                                <span>{c.name}</span><span className="text-zinc-500">{c.phone}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input aria-label="Customer name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Name" />
                      <Input aria-label="Customer phone" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone (optional)" inputMode="tel" />
                    </div>
                  </div>
                )}
              </div>

              {/* Discount */}
              <Field label="Discount">
                <div className="flex gap-2">
                  <Input type="number" min={0} value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder="0" />
                  <div className="flex shrink-0 rounded-lg bg-zinc-100 p-1">
                    {(["AMOUNT", "PERCENT"] as const).map((m) => (
                      <button key={m} type="button" onClick={() => setDiscountMode(m)}
                        className={cn("rounded-md px-3 text-sm font-medium", discountMode === m ? "bg-white shadow-sm" : "text-zinc-500")}>
                        {m === "AMOUNT" ? "₹" : "%"}
                      </button>
                    ))}
                  </div>
                </div>
              </Field>

              {/* Payment */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-zinc-700">Payment</span>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_OPTIONS.map((opt) => (
                    <button key={opt.value} type="button" onClick={() => setPaymentMethod(opt.value)}
                      className={cn("rounded-lg border py-2 text-sm font-medium transition",
                        paymentMethod === opt.value ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400")}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (frame number, accessories given, etc.)" />

              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between text-zinc-600"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
                {discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd>− {formatPrice(discount)}</dd></div>}
                <div className="flex justify-between border-t border-zinc-100 pt-2 text-base font-bold text-zinc-900"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
                <div className="flex justify-between text-xs text-zinc-500"><dt>GST included</dt><dd>{formatPrice(gst)}</dd></div>
              </dl>

              <Button variant="accent" className="w-full py-3 text-base" disabled={lines.length === 0} onClick={completeSale}>
                Complete sale · {formatPrice(total)}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Modal open={!!pickerProduct} onClose={() => setFloorPicker(null)} title="Which floor is it from?" size="sm">
        {pickerProduct && (
          <div className="space-y-2">
            <p className="mb-3 text-sm text-zinc-600">{pickerProduct.name} is on more than one floor.</p>
            {activeFloorIds
              .map((id) => ({ id, left: (floorStock.get(pickerProduct.id)?.get(id) ?? 0) - inBill(pickerProduct.id, id) }))
              .filter((f) => f.left > 0)
              .map((f, i) => (
                <button
                  key={f.id}
                  type="button"
                  autoFocus={i === 0}
                  onClick={() => {
                    addToBill(pickerProduct.id, f.id);
                    setFloorPicker(null);
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-zinc-200 px-4 py-3 text-left text-sm hover:border-zinc-900 focus:border-zinc-900 focus:outline-none"
                >
                  <span className="font-medium">{floorName(f.id)}</span>
                  <Badge tone="green">{f.left} available</Badge>
                </button>
              ))}
          </div>
        )}
      </Modal>

      <Modal open={!!done} onClose={resetBill} title="Sale completed" size="sm">
        {done && (
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <p className="mt-3 text-sm text-zinc-500">Invoice</p>
            <p className="text-xl font-bold">{done.number}</p>
            <p className="mt-1 text-2xl font-bold text-zinc-900">{formatPrice(done.total)}</p>
            <div className="mt-6 flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => window.open(`/admin/invoice/${done.id}`, "_blank")}>
                <Printer className="h-4 w-4" /> Print invoice
              </Button>
              <Button autoFocus className="flex-1" onClick={resetBill}>New sale</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
