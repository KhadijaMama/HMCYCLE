/**
 * Business rules that change state. Each function works on a draft
 * (a mutable copy of the state) so the same rules serve both the sample
 * data seeding and the live actions. These rules are what the real
 * backend must enforce too: never let stock go below zero, take online
 * orders from online-enabled locations, restock on cancel or return.
 */

import type {
  Actor,
  Address,
  CommerceState,
  Delivery,
  MovementType,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Result,
  StockAllocation,
} from "./types";

let idCounter = 0;
export function uid(prefix: string) {
  idCounter = (idCounter + 1) % 1_000_000;
  return `${prefix}_${Date.now().toString(36)}${idCounter.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function nowIso() {
  return new Date().toISOString();
}

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function fail<T = never>(error: string): Result<T> {
  return { ok: false, error };
}

export function log(
  d: CommerceState,
  actor: Actor,
  action: string,
  entity: string,
  details: string,
  at = nowIso(),
) {
  d.activity.unshift({
    id: uid("log"),
    userName: actor.name,
    role: actor.role,
    action,
    entity,
    details,
    at,
  });
  if (d.activity.length > 500) d.activity.length = 500;
}

/* ------------------------------------------------------------------ */
/* Stock                                                               */
/* ------------------------------------------------------------------ */

export function stockAt(d: CommerceState, productId: string, floorId: string) {
  return (
    d.stock.find((s) => s.productId === productId && s.floorId === floorId)
      ?.qty ?? 0
  );
}

export function totalStock(d: CommerceState, productId: string) {
  return d.stock
    .filter((s) => s.productId === productId)
    .reduce((sum, s) => sum + s.qty, 0);
}

export function floorLocationId(d: CommerceState, floorId: string) {
  return d.floors.find((f) => f.id === floorId)?.locationId ?? "";
}

/** Units of a product that online orders can use right now. */
export function onlineStock(d: CommerceState, productId: string) {
  const onlineFloors = new Set(
    d.floors
      .filter((f) => {
        const loc = d.locations.find((l) => l.id === f.locationId);
        return f.active && loc?.active && loc.allowOnline;
      })
      .map((f) => f.id),
  );
  return d.stock
    .filter((s) => s.productId === productId && onlineFloors.has(s.floorId))
    .reduce((sum, s) => sum + s.qty, 0);
}

type StockChange = {
  productId: string;
  floorId: string;
  delta: number;
  type: MovementType;
  ref: string;
  note: string;
  by: string;
  at?: string;
};

/** The only place stock numbers change. Refuses to go below zero. */
export function changeStock(d: CommerceState, change: StockChange): Result {
  const { productId, floorId, delta } = change;
  if (!Number.isFinite(delta) || delta === 0) return fail("Quantity must not be zero");
  let level = d.stock.find(
    (s) => s.productId === productId && s.floorId === floorId,
  );
  const current = level?.qty ?? 0;
  if (current + delta < 0) {
    const product = d.products.find((p) => p.id === productId);
    const floor = d.floors.find((f) => f.id === floorId);
    return fail(
      `Only ${current} of "${product?.name ?? "this product"}" on ${floor?.name ?? "this floor"}`,
    );
  }
  if (!level) {
    level = { productId, floorId, qty: 0 };
    d.stock.push(level);
  }
  level.qty = current + delta;
  d.movements.unshift({
    id: uid("mov"),
    productId,
    floorId,
    locationId: floorLocationId(d, floorId),
    type: change.type,
    qty: delta,
    balanceAfter: level.qty,
    ref: change.ref,
    note: change.note,
    by: change.by,
    createdAt: change.at ?? nowIso(),
  });
  return ok(undefined);
}

/**
 * Pick floors for an online order: online-enabled locations by priority,
 * then floors in order, taking what each has until the quantity is met.
 */
export function allocateOnline(
  d: CommerceState,
  productId: string,
  qty: number,
): Result<StockAllocation[]> {
  const locations = d.locations
    .filter((l) => l.active && l.allowOnline)
    .sort((a, b) => a.priority - b.priority);
  const allocations: StockAllocation[] = [];
  let remaining = qty;
  for (const loc of locations) {
    for (const floor of d.floors.filter((f) => f.locationId === loc.id && f.active)) {
      if (remaining === 0) break;
      const available = stockAt(d, productId, floor.id);
      if (available <= 0) continue;
      const take = Math.min(available, remaining);
      allocations.push({ floorId: floor.id, qty: take });
      remaining -= take;
    }
  }
  if (remaining > 0) {
    const product = d.products.find((p) => p.id === productId);
    return fail(
      `Only ${qty - remaining} of "${product?.name ?? "this product"}" available for online orders`,
    );
  }
  return ok(allocations);
}

/* ------------------------------------------------------------------ */
/* Pricing                                                             */
/* ------------------------------------------------------------------ */

export function couponDiscount(
  d: CommerceState,
  code: string,
  subtotal: number,
  at = nowIso(),
): Result<{ code: string; discount: number }> {
  const coupon = d.coupons.find(
    (c) => c.code.toUpperCase() === code.trim().toUpperCase(),
  );
  if (!coupon || !coupon.active) return fail("This coupon code is not valid");
  if (at < coupon.validFrom || at > coupon.validTo)
    return fail("This coupon has expired");
  if (coupon.usageLimit !== null && coupon.used >= coupon.usageLimit)
    return fail("This coupon has reached its usage limit");
  if (subtotal < coupon.minOrder)
    return fail(`Add items worth ₹${coupon.minOrder - subtotal} more to use this coupon`);
  let discount =
    coupon.type === "PERCENT"
      ? Math.round((subtotal * coupon.value) / 100)
      : coupon.value;
  if (coupon.maxDiscount !== null) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.min(discount, subtotal);
  return ok({ code: coupon.code, discount });
}

export function shippingFor(d: CommerceState, subtotal: number) {
  if (subtotal <= 0) return 0;
  return subtotal >= d.settings.freeShippingAbove ? 0 : d.settings.shippingFee;
}

/** GST already included in the item prices, after the discount share. */
function includedTax(d: CommerceState, items: OrderItem[], subtotal: number, discount: number) {
  const gross = items.reduce((sum, item) => {
    const rate = d.products.find((p) => p.id === item.productId)?.taxRate ?? 12;
    return sum + (item.price * item.qty * rate) / (100 + rate);
  }, 0);
  const share = subtotal > 0 ? 1 - discount / subtotal : 1;
  return Math.round(gross * share);
}

function nextNumber(d: CommerceState, kind: "order" | "invoice") {
  d.counters[kind] += 1;
  const prefix = kind === "order" ? d.settings.orderPrefix : d.settings.invoicePrefix;
  return `${prefix}-${String(d.counters[kind]).padStart(5, "0")}`;
}

function nextTracking(d: CommerceState) {
  d.counters.tracking += 1;
  return `HMC${String(100000 + d.counters.tracking)}IN`;
}

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

export type OnlineOrderInput = {
  customerId: string | null;
  customer: { name: string; email: string; phone: string };
  address: Address;
  items: { productId: string; qty: number }[];
  couponCode?: string;
  paymentMethod: PaymentMethod;
  notes?: string;
};

export function placeOnlineOrder(
  d: CommerceState,
  input: OnlineOrderInput,
  actor: Actor,
  at = nowIso(),
): Result<Order> {
  if (input.items.length === 0) return fail("Your cart is empty");

  const items: OrderItem[] = [];
  for (const line of input.items) {
    const product = d.products.find((p) => p.id === line.productId);
    if (!product || product.status !== "ACTIVE")
      return fail("A product in your cart is no longer available");
    if (line.qty <= 0) return fail("Quantity must be at least 1");
    const allocation = allocateOnline(d, product.id, line.qty);
    if (!allocation.ok) return allocation;
    items.push({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      image: product.images[0] ?? "",
      price: product.price,
      qty: line.qty,
      allocations: allocation.data,
    });
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  let discount = 0;
  let couponCode = "";
  if (input.couponCode?.trim()) {
    const coupon = couponDiscount(d, input.couponCode, subtotal, at);
    if (!coupon.ok) return coupon;
    discount = coupon.data.discount;
    couponCode = coupon.data.code;
  }
  const shipping = shippingFor(d, subtotal - discount);
  const orderNumber = nextNumber(d, "order");

  for (const item of items) {
    for (const a of item.allocations) {
      const res = changeStock(d, {
        productId: item.productId,
        floorId: a.floorId,
        delta: -a.qty,
        type: "SALE_ONLINE",
        ref: orderNumber,
        note: "Online order",
        by: actor.name,
        at,
      });
      if (!res.ok) return res;
    }
  }

  if (couponCode) {
    const coupon = d.coupons.find((c) => c.code === couponCode);
    if (coupon) coupon.used += 1;
  }

  const order: Order = {
    id: uid("ord"),
    orderNumber,
    channel: "ONLINE",
    customerId: input.customerId,
    customer: input.customer,
    shippingAddress: input.address,
    items,
    subtotal,
    discount,
    couponCode,
    shipping,
    tax: includedTax(d, items, subtotal, discount),
    total: subtotal - discount + shipping,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentMethod === "COD" || ["RAZORPAY", "STRIPE", "PAYPAL"].includes(input.paymentMethod) ? "PENDING" : "PAID",
    status: "PLACED",
    statusHistory: [{ status: "PLACED", at, by: actor.name, note: "" }],
    locationId: null,
    delivery: null,
    notes: input.notes ?? "",
    createdBy: actor.name,
    createdAt: at,
  };
  const delivery = ensureDelivery(d, order);
  delivery.events.push({
    id: uid("trk"),
    title: "Order placed",
    location: "",
    note: "",
    at,
  });
  d.orders.unshift(order);
  log(d, actor, "Placed order", "Order", `${orderNumber} · ₹${order.total}`, at);
  return ok(order);
}

export type ShopSaleInput = {
  locationId: string;
  items: { productId: string; floorId: string; qty: number; price: number }[];
  customer: { name: string; email: string; phone: string };
  customerId: string | null;
  discount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
};

/** Counter sale in a shop. Stock leaves the chosen floor immediately. */
export function createShopSale(
  d: CommerceState,
  input: ShopSaleInput,
  actor: Actor,
  at = nowIso(),
): Result<Order> {
  if (input.items.length === 0) return fail("Add at least one product");
  const location = d.locations.find((l) => l.id === input.locationId);
  if (!location) return fail("Choose the shop where this sale happened");

  // Check every line before touching stock so a failed sale changes nothing.
  const needed = new Map<string, number>();
  for (const line of input.items) {
    if (line.qty <= 0) return fail("Quantity must be at least 1");
    const key = `${line.productId}|${line.floorId}`;
    needed.set(key, (needed.get(key) ?? 0) + line.qty);
  }
  for (const [key, qty] of needed) {
    const [productId, floorId] = key.split("|");
    const have = stockAt(d, productId, floorId);
    if (have < qty) {
      const product = d.products.find((p) => p.id === productId);
      const floor = d.floors.find((f) => f.id === floorId);
      return fail(`Only ${have} of "${product?.name}" on ${floor?.name}`);
    }
  }

  const orderNumber = nextNumber(d, "invoice");
  const items: OrderItem[] = input.items.map((line) => {
    const product = d.products.find((p) => p.id === line.productId)!;
    return {
      productId: product.id,
      name: product.name,
      sku: product.sku,
      image: product.images[0] ?? "",
      price: line.price,
      qty: line.qty,
      allocations: [{ floorId: line.floorId, qty: line.qty }],
    };
  });
  for (const item of items) {
    changeStock(d, {
      productId: item.productId,
      floorId: item.allocations[0].floorId,
      delta: -item.qty,
      type: "SALE_SHOP",
      ref: orderNumber,
      note: `Counter sale at ${location.name}`,
      by: actor.name,
      at,
    });
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discount = Math.min(Math.max(0, Math.round(input.discount)), subtotal);
  const order: Order = {
    id: uid("ord"),
    orderNumber,
    channel: "SHOP",
    customerId: input.customerId,
    customer: input.customer,
    shippingAddress: null,
    items,
    subtotal,
    discount,
    couponCode: "",
    shipping: 0,
    tax: includedTax(d, items, subtotal, discount),
    total: subtotal - discount,
    paymentMethod: input.paymentMethod,
    paymentStatus: "PAID",
    status: "DELIVERED",
    statusHistory: [
      { status: "DELIVERED", at, by: actor.name, note: `Sold at ${location.name}` },
    ],
    locationId: location.id,
    delivery: null,
    notes: input.notes ?? "",
    createdBy: actor.name,
    createdAt: at,
  };
  d.orders.unshift(order);
  log(d, actor, "Shop sale", "Sale", `${orderNumber} at ${location.name} · ₹${order.total}`, at);
  return ok(order);
}

/** Which statuses an order may move to next. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["OUT_FOR_DELIVERY", "DELIVERED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
};

function ensureDelivery(d: CommerceState, order: Order): Delivery {
  if (!order.delivery) {
    order.delivery = {
      partner: d.settings.deliveryPartners[0] ?? "HM Fleet",
      trackingNumber: nextTracking(d),
      agentName: "",
      agentPhone: "",
      expectedDate: "",
      events: [],
    };
  }
  return order.delivery;
}

function restock(
  d: CommerceState,
  order: Order,
  type: MovementType,
  actor: Actor,
  at: string,
) {
  for (const item of order.items) {
    for (const a of item.allocations) {
      changeStock(d, {
        productId: item.productId,
        floorId: a.floorId,
        delta: a.qty,
        type,
        ref: order.orderNumber,
        note: type === "RETURN" ? "Returned by customer" : "Order cancelled",
        by: actor.name,
        at,
      });
    }
  }
}

export function setOrderStatus(
  d: CommerceState,
  orderId: string,
  status: OrderStatus,
  note: string,
  actor: Actor,
  at = nowIso(),
): Result<Order> {
  const order = d.orders.find((o) => o.id === orderId);
  if (!order) return fail("Order not found");
  if (!NEXT_STATUSES[order.status].includes(status))
    return fail(`An order that is ${order.status.toLowerCase().replace(/_/g, " ")} cannot move to ${status.toLowerCase().replace(/_/g, " ")}`);

  if (status === "CANCELLED") {
    restock(d, order, "CANCEL_RESTOCK", actor, at);
    if (order.paymentStatus === "PAID") order.paymentStatus = "REFUNDED";
  }
  if (status === "RETURNED") {
    restock(d, order, "RETURN", actor, at);
    if (order.paymentStatus === "PAID") order.paymentStatus = "REFUNDED";
  }
  if (status === "DELIVERED" && order.paymentMethod === "COD") {
    order.paymentStatus = "PAID";
  }

  if (order.channel === "ONLINE") {
    const city = order.shippingAddress?.city ?? "";
    const firstFloor = order.items[0]?.allocations[0]?.floorId;
    const packedAt =
      d.locations.find((l) => l.id === floorLocationId(d, firstFloor ?? ""))?.name ??
      "warehouse";
    const events: Partial<Record<OrderStatus, [string, string]>> = {
      CONFIRMED: ["Order confirmed", ""],
      PACKED: ["Packed and ready to ship", packedAt],
      SHIPPED: ["Shipped", packedAt],
      OUT_FOR_DELIVERY: ["Out for delivery", city],
      DELIVERED: ["Delivered", city],
      CANCELLED: ["Order cancelled", ""],
      RETURNED: ["Returned to store", packedAt],
    };
    const event = events[status];
    if (event) {
      const delivery = ensureDelivery(d, order);
      delivery.events.unshift({
        id: uid("trk"),
        title: status === "SHIPPED" ? `Shipped via ${delivery.partner}` : event[0],
        location: event[1],
        note,
        at,
      });
    }
  }

  order.status = status;
  order.statusHistory.push({ status, at, by: actor.name, note });
  log(d, actor, "Changed order status", "Order", `${order.orderNumber} → ${status}`, at);
  return ok(order);
}

export type DeliveryInput = {
  partner: string;
  trackingNumber: string;
  agentName: string;
  agentPhone: string;
  expectedDate: string;
};

export function assignDelivery(
  d: CommerceState,
  orderId: string,
  input: DeliveryInput,
  actor: Actor,
  at = nowIso(),
): Result<Order> {
  const order = d.orders.find((o) => o.id === orderId);
  if (!order) return fail("Order not found");
  if (order.channel !== "ONLINE") return fail("Shop sales have no delivery");
  const delivery = ensureDelivery(d, order);
  delivery.partner = input.partner || delivery.partner;
  delivery.trackingNumber = input.trackingNumber.trim() || delivery.trackingNumber;
  delivery.agentName = input.agentName;
  delivery.agentPhone = input.agentPhone;
  delivery.expectedDate = input.expectedDate;
  log(d, actor, "Updated delivery", "Delivery", `${order.orderNumber} · ${delivery.partner} ${delivery.trackingNumber}`, at);
  return ok(order);
}

export function addTrackingEvent(
  d: CommerceState,
  orderId: string,
  input: { title: string; location: string; note: string },
  actor: Actor,
  at = nowIso(),
): Result<Order> {
  const order = d.orders.find((o) => o.id === orderId);
  if (!order) return fail("Order not found");
  if (!input.title.trim()) return fail("Enter what happened");
  const delivery = ensureDelivery(d, order);
  delivery.events.unshift({ id: uid("trk"), ...input, at });
  log(d, actor, "Added tracking update", "Delivery", `${order.orderNumber}: ${input.title}`, at);
  return ok(order);
}
