"use client";

/**
 * Every change the screens can make. Each action checks who is signed in
 * and whether they may do it, applies the rule from ops.ts, writes the
 * activity log and returns { ok, data } or { ok: false, error }.
 *
 * To connect the real backend, replace the body of each action with the
 * matching API request; screens do not need to change.
 */

import { getState, mutate } from "./store";
import * as ops from "./ops";
import { fail, log, nowIso, ok, uid } from "./ops";
import { canAccess } from "./permissions";
import { emitOrderEvent, emitStatusEvent } from "./events";
import { slugify } from "@/lib/utils";
import type {
  AnnouncementBar,
  BlogPost,
  CmsPage,
  HomeSection,
  OrderPayment,
  PaymentSettings,
  PopupConfig,
  SeoMeta,
  SeoSettings,
  SocialLinks,
  WaConversation,
  WaMessage,
  WaTemplate,
  WhatsAppSettings,
  Actor,
  Brand,
  Category,
  CommerceState,
  Coupon,
  Customer,
  Floor,
  Location,
  ModuleKey,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  Result,
  SavedAddress,
  Settings,
  StaffUser,
} from "./types";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function currentStaff(d: CommerceState) {
  const staff = d.staff.find((s) => s.id === d.session.staffId);
  return staff && staff.active ? staff : null;
}

/** Thrown inside mutate to discard the draft when a rule fails. */
class AbortChange extends Error {}

/**
 * Run a staff action if the signed-in user may open `module`. If a rule
 * fails, the error is returned and nothing is saved.
 */
function staffAction<T>(
  module: ModuleKey,
  run: (d: CommerceState, actor: Actor, staff: StaffUser) => Result<T>,
): Result<T> {
  const staff = currentStaff(getState());
  if (!staff) return fail("Please sign in again");
  if (!canAccess(staff, module)) return fail("You do not have access to this module");
  let outcome: Result<T> = fail("Nothing changed");
  try {
    mutate((d) => {
      outcome = run(d, { name: staff.name, role: staff.role }, currentStaff(d)!);
      if (!outcome.ok) throw new AbortChange();
    });
  } catch (error) {
    if (!(error instanceof AbortChange)) throw error;
  }
  return outcome;
}

function canUseLocation(staff: StaffUser, locationId: string) {
  return (
    staff.role === "SUPER_ADMIN" ||
    staff.locationIds.length === 0 ||
    staff.locationIds.includes(locationId)
  );
}

function requireText(value: string, label: string): Result<undefined> {
  return value.trim() ? ok(undefined) : fail(`${label} is required`);
}

/* ------------------------------------------------------------------ */
/* Staff sign-in                                                       */
/* ------------------------------------------------------------------ */

export function staffLogin(email: string, password: string): Result<StaffUser> {
  const staff = getState().staff.find(
    (s) => s.email.toLowerCase() === email.trim().toLowerCase(),
  );
  if (!staff || staff.password !== password) return fail("Wrong email or password");
  if (!staff.active) return fail("This account is disabled. Contact the super admin.");
  mutate((d) => {
    d.session.staffId = staff.id;
    const user = d.staff.find((s) => s.id === staff.id)!;
    user.lastLoginAt = nowIso();
    log(d, { name: staff.name, role: staff.role }, "Signed in", "Session", staff.email);
  });
  return ok(staff);
}

export function staffLogout() {
  mutate((d) => {
    d.session.staffId = null;
  });
}

export function changeOwnPassword(current: string, next: string): Result {
  const staff = currentStaff(getState());
  if (!staff) return fail("Please sign in again");
  if (staff.password !== current) return fail("Current password is wrong");
  if (next.length < 6) return fail("New password must be at least 6 characters");
  mutate((d) => {
    d.staff.find((s) => s.id === staff.id)!.password = next;
    log(d, { name: staff.name, role: staff.role }, "Changed password", "Staff", staff.email);
  });
  return ok(undefined);
}

/* ------------------------------------------------------------------ */
/* Products, categories, brands                                        */
/* ------------------------------------------------------------------ */

export type ProductInput = Omit<Product, "id" | "createdAt" | "updatedAt" | "slug"> & {
  slug?: string;
};

function validateProduct(d: CommerceState, input: ProductInput, id?: string): Result {
  for (const [value, label] of [
    [input.name, "Product name"],
    [input.sku, "SKU"],
  ] as const) {
    const res = requireText(value, label);
    if (!res.ok) return res;
  }
  if (!d.categories.some((c) => c.id === input.categoryId)) return fail("Choose a category");
  if (!d.brands.some((b) => b.id === input.brandId)) return fail("Choose a brand");
  if (!(input.price > 0)) return fail("Selling price must be more than 0");
  if (input.mrp < input.price) return fail("MRP cannot be lower than the selling price");
  if (input.costPrice < 0) return fail("Cost price cannot be negative");
  if (d.products.some((p) => p.id !== id && p.sku.toLowerCase() === input.sku.trim().toLowerCase()))
    return fail(`SKU ${input.sku} is already used by another product`);
  if (input.ageMin !== null && input.ageMax !== null && input.ageMin > input.ageMax)
    return fail("Minimum age cannot be more than maximum age");
  return ok(undefined);
}

function uniqueSlug(d: CommerceState, base: string, id?: string) {
  const root = slugify(base) || "product";
  let slug = root;
  let n = 2;
  while (d.products.some((p) => p.slug === slug && p.id !== id)) slug = `${root}-${n++}`;
  return slug;
}

export function saveProduct(input: ProductInput, id?: string): Result<Product> {
  return staffAction("products", (d, actor) => {
    const valid = validateProduct(d, input, id);
    if (!valid.ok) return valid;
    const now = nowIso();
    const clean = { ...input, name: input.name.trim(), sku: input.sku.trim().toUpperCase(), images: input.images.filter(Boolean) };
    if (id) {
      const index = d.products.findIndex((p) => p.id === id);
      if (index < 0) return fail("Product not found");
      const updated: Product = {
        ...d.products[index],
        ...clean,
        slug: uniqueSlug(d, input.slug || input.name, id),
        updatedAt: now,
      };
      d.products[index] = updated;
      log(d, actor, "Updated product", "Product", `${updated.name} (${updated.sku})`);
      return ok(updated);
    }
    const created: Product = {
      ...clean,
      id: uid("prod"),
      slug: uniqueSlug(d, input.slug || input.name),
      createdAt: now,
      updatedAt: now,
    };
    d.products.unshift(created);
    log(d, actor, "Added product", "Product", `${created.name} (${created.sku})`);
    return ok(created);
  });
}

export function setProductStatus(id: string, status: Product["status"]): Result {
  return staffAction("products", (d, actor) => {
    const product = d.products.find((p) => p.id === id);
    if (!product) return fail("Product not found");
    product.status = status;
    product.updatedAt = nowIso();
    log(d, actor, `Set product ${status.toLowerCase()}`, "Product", product.name);
    return ok(undefined);
  });
}

export function deleteProduct(id: string): Result {
  return staffAction("products", (d, actor) => {
    const product = d.products.find((p) => p.id === id);
    if (!product) return fail("Product not found");
    if (d.orders.some((o) => o.items.some((i) => i.productId === id)))
      return fail("This product has orders. Archive it instead of deleting.");
    if (ops.totalStock(d, id) > 0)
      return fail("This product still has stock. Move or adjust the stock to 0 first.");
    d.products = d.products.filter((p) => p.id !== id);
    d.stock = d.stock.filter((s) => s.productId !== id);
    log(d, actor, "Deleted product", "Product", product.name);
    return ok(undefined);
  });
}

export type CategoryInput = Omit<Category, "id" | "slug"> & { slug?: string };

export function saveCategory(input: CategoryInput, id?: string): Result<Category> {
  return staffAction("categories", (d, actor) => {
    const name = requireText(input.name, "Category name");
    if (!name.ok) return name;
    const slug = slugify(input.slug || input.name);
    if (d.categories.some((c) => c.slug === slug && c.id !== id))
      return fail("Another category already uses this name");
    if (id && input.parentId === id) return fail("A category cannot be its own parent");
    if (id) {
      const category = d.categories.find((c) => c.id === id);
      if (!category) return fail("Category not found");
      Object.assign(category, { ...input, name: input.name.trim(), slug });
      log(d, actor, "Updated category", "Category", category.name);
      return ok(category);
    }
    const created: Category = { ...input, name: input.name.trim(), slug, id: uid("cat") };
    d.categories.push(created);
    log(d, actor, "Added category", "Category", created.name);
    return ok(created);
  });
}

export function deleteCategory(id: string): Result {
  return staffAction("categories", (d, actor) => {
    const category = d.categories.find((c) => c.id === id);
    if (!category) return fail("Category not found");
    const count = d.products.filter((p) => p.categoryId === id).length;
    if (count > 0) return fail(`${count} products use this category. Move them first.`);
    if (d.categories.some((c) => c.parentId === id)) return fail("Remove or move its sub-categories first");
    d.categories = d.categories.filter((c) => c.id !== id);
    log(d, actor, "Deleted category", "Category", category.name);
    return ok(undefined);
  });
}

export type BrandInput = Omit<Brand, "id" | "slug">;

export function saveBrand(input: BrandInput, id?: string): Result<Brand> {
  return staffAction("brands", (d, actor) => {
    const name = requireText(input.name, "Brand name");
    if (!name.ok) return name;
    const slug = slugify(input.name);
    if (d.brands.some((b) => b.slug === slug && b.id !== id)) return fail("This brand already exists");
    if (id) {
      const brand = d.brands.find((b) => b.id === id);
      if (!brand) return fail("Brand not found");
      Object.assign(brand, { ...input, name: input.name.trim(), slug });
      log(d, actor, "Updated brand", "Brand", brand.name);
      return ok(brand);
    }
    const created: Brand = { ...input, name: input.name.trim(), slug, id: uid("brand") };
    d.brands.push(created);
    log(d, actor, "Added brand", "Brand", created.name);
    return ok(created);
  });
}

export function deleteBrand(id: string): Result {
  return staffAction("brands", (d, actor) => {
    const brand = d.brands.find((b) => b.id === id);
    if (!brand) return fail("Brand not found");
    const count = d.products.filter((p) => p.brandId === id).length;
    if (count > 0) return fail(`${count} products use this brand. Change them first.`);
    d.brands = d.brands.filter((b) => b.id !== id);
    log(d, actor, "Deleted brand", "Brand", brand.name);
    return ok(undefined);
  });
}

/* ------------------------------------------------------------------ */
/* Locations and floors                                                */
/* ------------------------------------------------------------------ */

export type LocationInput = Omit<Location, "id">;

export function saveLocation(input: LocationInput, id?: string): Result<Location> {
  return staffAction("locations", (d, actor) => {
    for (const [v, l] of [[input.name, "Name"], [input.code, "Code"]] as const) {
      const r = requireText(v, l);
      if (!r.ok) return r;
    }
    const code = input.code.trim().toUpperCase();
    if (d.locations.some((l) => l.code === code && l.id !== id)) return fail(`Code ${code} is already used`);
    if (id) {
      const location = d.locations.find((l) => l.id === id);
      if (!location) return fail("Location not found");
      Object.assign(location, { ...input, code });
      log(d, actor, "Updated location", "Location", location.name);
      return ok(location);
    }
    const created: Location = { ...input, code, id: uid("loc") };
    d.locations.push(created);
    d.floors.push({ id: uid("fl"), locationId: created.id, name: "Ground Floor", code: "G", active: true });
    log(d, actor, "Added location", "Location", `${created.name} (${created.type.toLowerCase()})`);
    return ok(created);
  });
}

export function deleteLocation(id: string): Result {
  return staffAction("locations", (d, actor) => {
    const location = d.locations.find((l) => l.id === id);
    if (!location) return fail("Location not found");
    const floorIds = d.floors.filter((f) => f.locationId === id).map((f) => f.id);
    if (d.stock.some((s) => floorIds.includes(s.floorId) && s.qty > 0))
      return fail("This location still has stock. Transfer it out first.");
    if (d.movements.some((m) => m.locationId === id) || d.orders.some((o) => o.locationId === id))
      return fail("This location has history. Mark it inactive instead of deleting.");
    d.locations = d.locations.filter((l) => l.id !== id);
    d.floors = d.floors.filter((f) => f.locationId !== id);
    log(d, actor, "Deleted location", "Location", location.name);
    return ok(undefined);
  });
}

export type FloorInput = Omit<Floor, "id">;

export function saveFloor(input: FloorInput, id?: string): Result<Floor> {
  return staffAction("locations", (d, actor) => {
    const r = requireText(input.name, "Floor name");
    if (!r.ok) return r;
    if (!d.locations.some((l) => l.id === input.locationId)) return fail("Choose a location");
    if (id) {
      const floor = d.floors.find((f) => f.id === id);
      if (!floor) return fail("Floor not found");
      Object.assign(floor, input);
      log(d, actor, "Updated floor", "Floor", floor.name);
      return ok(floor);
    }
    const created: Floor = { ...input, id: uid("fl") };
    d.floors.push(created);
    log(d, actor, "Added floor", "Floor", created.name);
    return ok(created);
  });
}

export function deleteFloor(id: string): Result {
  return staffAction("locations", (d, actor) => {
    const floor = d.floors.find((f) => f.id === id);
    if (!floor) return fail("Floor not found");
    if (d.stock.some((s) => s.floorId === id && s.qty > 0)) return fail("This floor still has stock. Transfer it first.");
    if (d.movements.some((m) => m.floorId === id)) return fail("This floor has stock history. Mark it inactive instead.");
    d.floors = d.floors.filter((f) => f.id !== id);
    log(d, actor, "Deleted floor", "Floor", floor.name);
    return ok(undefined);
  });
}

/* ------------------------------------------------------------------ */
/* Stock                                                               */
/* ------------------------------------------------------------------ */

function checkFloorAccess(d: CommerceState, staff: StaffUser, floorId: string): Result {
  const floor = d.floors.find((f) => f.id === floorId);
  if (!floor) return fail("Choose a floor");
  if (!canUseLocation(staff, floor.locationId)) return fail("You are not assigned to this location");
  return ok(undefined);
}

/** Goods received from a supplier into a floor. */
export function receiveStock(input: {
  productId: string;
  floorId: string;
  qty: number;
  ref: string;
  note: string;
}): Result {
  return staffAction("inventory", (d, actor, staff) => {
    const access = checkFloorAccess(d, staff, input.floorId);
    if (!access.ok) return access;
    if (!(input.qty > 0)) return fail("Quantity must be more than 0");
    const res = ops.changeStock(d, { ...input, delta: Math.round(input.qty), type: "STOCK_IN", by: actor.name, note: input.note || "Stock received" });
    if (res.ok) log(d, actor, "Received stock", "Stock", `${input.qty} × ${d.products.find((p) => p.id === input.productId)?.name}`);
    return res;
  });
}

/** Move stock between floors, shops, warehouses or godowns. */
export function transferStock(input: {
  productId: string;
  fromFloorId: string;
  toFloorId: string;
  qty: number;
  note: string;
}): Result {
  return staffAction("inventory", (d, actor, staff) => {
    if (input.fromFloorId === input.toFloorId) return fail("Choose a different destination");
    const from = checkFloorAccess(d, staff, input.fromFloorId);
    if (!from.ok) return from;
    if (!d.floors.some((f) => f.id === input.toFloorId)) return fail("Choose a destination");
    if (!(input.qty > 0)) return fail("Quantity must be more than 0");
    const ref = `TRF-${Date.now().toString().slice(-6)}`;
    const qty = Math.round(input.qty);
    const out = ops.changeStock(d, { productId: input.productId, floorId: input.fromFloorId, delta: -qty, type: "TRANSFER_OUT", ref, note: input.note, by: actor.name });
    if (!out.ok) return out;
    const inn = ops.changeStock(d, { productId: input.productId, floorId: input.toFloorId, delta: qty, type: "TRANSFER_IN", ref, note: input.note, by: actor.name });
    if (!inn.ok) return inn;
    const name = (id: string) => d.floors.find((f) => f.id === id)?.name;
    log(d, actor, "Transferred stock", "Stock", `${qty} × ${d.products.find((p) => p.id === input.productId)?.name}: ${name(input.fromFloorId)} → ${name(input.toFloorId)}`);
    return ok(undefined);
  });
}

/** Correct a stock count after a physical check, damage or loss. */
export function adjustStock(input: {
  productId: string;
  floorId: string;
  newQty: number;
  reason: string;
}): Result {
  return staffAction("inventory", (d, actor, staff) => {
    const access = checkFloorAccess(d, staff, input.floorId);
    if (!access.ok) return access;
    if (!(input.newQty >= 0)) return fail("Count cannot be negative");
    if (!input.reason.trim()) return fail("Write a reason for the adjustment");
    const current = ops.stockAt(d, input.productId, input.floorId);
    const delta = Math.round(input.newQty) - current;
    if (delta === 0) return fail("The count is the same as the system stock");
    const res = ops.changeStock(d, { productId: input.productId, floorId: input.floorId, delta, type: "ADJUSTMENT", ref: "ADJ", note: input.reason, by: actor.name });
    if (res.ok) log(d, actor, "Adjusted stock", "Stock", `${d.products.find((p) => p.id === input.productId)?.name}: ${current} → ${input.newQty} (${input.reason})`);
    return res;
  });
}

/* ------------------------------------------------------------------ */
/* Orders, shop sales, deliveries                                      */
/* ------------------------------------------------------------------ */

export function updateOrderStatus(orderId: string, status: OrderStatus, note = ""): Result<Order> {
  const result = staffAction("orders", (d, actor) => ops.setOrderStatus(d, orderId, status, note, actor));
  if (result.ok) emitStatusEvent(status, orderId);
  return result;
}

export function markOrderPaid(orderId: string): Result {
  return staffAction("orders", (d, actor) => {
    const order = d.orders.find((o) => o.id === orderId);
    if (!order) return fail("Order not found");
    order.paymentStatus = "PAID";
    log(d, actor, "Marked order paid", "Order", order.orderNumber);
    return ok(undefined);
  });
}

export function saveOrderNote(orderId: string, notes: string): Result {
  return staffAction("orders", (d, actor) => {
    const order = d.orders.find((o) => o.id === orderId);
    if (!order) return fail("Order not found");
    order.notes = notes;
    log(d, actor, "Updated order note", "Order", order.orderNumber);
    return ok(undefined);
  });
}

export function updateDelivery(orderId: string, input: ops.DeliveryInput): Result<Order> {
  return staffAction("deliveries", (d, actor) => ops.assignDelivery(d, orderId, input, actor));
}

export function addTracking(orderId: string, input: { title: string; location: string; note: string }): Result<Order> {
  return staffAction("deliveries", (d, actor) => ops.addTrackingEvent(d, orderId, input, actor));
}

/** Delivery staff can move shipped orders along from the deliveries screen. */
function updateDeliveryStatusInner(orderId: string, status: OrderStatus, note = ""): Result<Order> {
  return staffAction("deliveries", (d, actor) => {
    if (!["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(status))
      return fail("Use the Orders screen for this status");
    return ops.setOrderStatus(d, orderId, status, note, actor);
  });
}

export function updateDeliveryStatus(orderId: string, status: OrderStatus, note = ""): Result<Order> {
  const result = updateDeliveryStatusInner(orderId, status, note);
  if (result.ok) emitStatusEvent(status, orderId);
  return result;
}

export function createShopSale(input: ops.ShopSaleInput): Result<Order> {
  return staffAction("pos", (d, actor, staff) => {
    if (!canUseLocation(staff, input.locationId)) return fail("You are not assigned to this shop");
    return ops.createShopSale(d, input, actor);
  });
}

/* ------------------------------------------------------------------ */
/* Customers (admin side)                                              */
/* ------------------------------------------------------------------ */

export function setCustomerBlocked(id: string, blocked: boolean): Result {
  return staffAction("customers", (d, actor) => {
    const customer = d.customers.find((c) => c.id === id);
    if (!customer) return fail("Customer not found");
    customer.blocked = blocked;
    if (blocked && d.session.customerId === id) d.session.customerId = null;
    log(d, actor, blocked ? "Blocked customer" : "Unblocked customer", "Customer", customer.email);
    return ok(undefined);
  });
}

export function adminSaveCustomer(input: { name: string; email: string; phone: string }, id?: string): Result<Customer> {
  return staffAction("customers", (d, actor) => {
    for (const [v, l] of [[input.name, "Name"], [input.phone, "Phone"]] as const) {
      const r = requireText(v, l);
      if (!r.ok) return r;
    }
    const email = input.email.trim().toLowerCase();
    if (email && d.customers.some((c) => c.email === email && c.id !== id)) return fail("A customer with this email already exists");
    if (id) {
      const customer = d.customers.find((c) => c.id === id);
      if (!customer) return fail("Customer not found");
      Object.assign(customer, { name: input.name.trim(), email, phone: input.phone.trim() });
      log(d, actor, "Updated customer", "Customer", customer.name);
      return ok(customer);
    }
    const created: Customer = {
      id: uid("cust"),
      name: input.name.trim(),
      email,
      phone: input.phone.trim(),
      password: Math.random().toString(36).slice(2, 10),
      addresses: [],
      blocked: false,
      createdAt: nowIso(),
    };
    d.customers.unshift(created);
    log(d, actor, "Added customer", "Customer", created.name);
    return ok(created);
  });
}

/* ------------------------------------------------------------------ */
/* Coupons                                                             */
/* ------------------------------------------------------------------ */

export type CouponInput = Omit<Coupon, "id" | "used">;

export function saveCoupon(input: CouponInput, id?: string): Result<Coupon> {
  return staffAction("coupons", (d, actor) => {
    const code = input.code.trim().toUpperCase().replace(/\s+/g, "");
    if (!code) return fail("Coupon code is required");
    if (d.coupons.some((c) => c.code === code && c.id !== id)) return fail("This code already exists");
    if (!(input.value > 0)) return fail("Discount must be more than 0");
    if (input.type === "PERCENT" && input.value > 90) return fail("Percent discount cannot be more than 90");
    if (input.validTo < input.validFrom) return fail("End date must be after start date");
    if (id) {
      const coupon = d.coupons.find((c) => c.id === id);
      if (!coupon) return fail("Coupon not found");
      Object.assign(coupon, { ...input, code });
      log(d, actor, "Updated coupon", "Coupon", code);
      return ok(coupon);
    }
    const created: Coupon = { ...input, code, id: uid("cpn"), used: 0 };
    d.coupons.unshift(created);
    log(d, actor, "Added coupon", "Coupon", code);
    return ok(created);
  });
}

export function deleteCoupon(id: string): Result {
  return staffAction("coupons", (d, actor) => {
    const coupon = d.coupons.find((c) => c.id === id);
    if (!coupon) return fail("Coupon not found");
    d.coupons = d.coupons.filter((c) => c.id !== id);
    log(d, actor, "Deleted coupon", "Coupon", coupon.code);
    return ok(undefined);
  });
}

/* ------------------------------------------------------------------ */
/* Staff management (super admin)                                      */
/* ------------------------------------------------------------------ */

export type StaffInput = Omit<StaffUser, "id" | "createdAt" | "lastLoginAt">;

export function saveStaff(input: StaffInput, id?: string): Result<StaffUser> {
  return staffAction("staff", (d, actor, me) => {
    if (me.role !== "SUPER_ADMIN") return fail("Only a super admin can manage staff");
    for (const [v, l] of [[input.name, "Name"], [input.email, "Email"]] as const) {
      const r = requireText(v, l);
      if (!r.ok) return r;
    }
    const email = input.email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email");
    if (d.staff.some((s) => s.email === email && s.id !== id)) return fail("Another staff member uses this email");
    if (!id && input.password.length < 6) return fail("Password must be at least 6 characters");
    if (id && input.password && input.password.length < 6) return fail("Password must be at least 6 characters");
    if (input.role === "ADMIN" && input.modules.length === 0) return fail("Give this admin at least one module");
    const modules = input.role === "SUPER_ADMIN" ? [] : input.modules;
    if (id) {
      const staff = d.staff.find((s) => s.id === id);
      if (!staff) return fail("Staff member not found");
      if (staff.id === me.id && (!input.active || input.role !== "SUPER_ADMIN"))
        return fail("You cannot disable or demote your own account");
      const superAdmins = d.staff.filter((s) => s.role === "SUPER_ADMIN" && s.active);
      if (staff.role === "SUPER_ADMIN" && (input.role !== "SUPER_ADMIN" || !input.active) && superAdmins.length <= 1)
        return fail("There must be at least one active super admin");
      Object.assign(staff, {
        ...input,
        email,
        modules,
        password: input.password || staff.password,
      });
      log(d, actor, "Updated staff", "Staff", `${staff.name} (${staff.role})`);
      return ok(staff);
    }
    const created: StaffUser = {
      ...input,
      email,
      modules,
      id: uid("staff"),
      createdAt: nowIso(),
      lastLoginAt: null,
    };
    d.staff.push(created);
    log(d, actor, "Created staff", "Staff", `${created.name} (${created.role})`);
    return ok(created);
  });
}

export function deleteStaff(id: string): Result {
  return staffAction("staff", (d, actor, me) => {
    if (me.role !== "SUPER_ADMIN") return fail("Only a super admin can manage staff");
    if (id === me.id) return fail("You cannot delete your own account");
    const staff = d.staff.find((s) => s.id === id);
    if (!staff) return fail("Staff member not found");
    if (staff.role === "SUPER_ADMIN" && d.staff.filter((s) => s.role === "SUPER_ADMIN").length <= 1)
      return fail("There must be at least one super admin");
    d.staff = d.staff.filter((s) => s.id !== id);
    log(d, actor, "Deleted staff", "Staff", staff.name);
    return ok(undefined);
  });
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export function saveSettings(input: Settings): Result {
  return staffAction("settings", (d, actor) => {
    const r = requireText(input.storeName, "Store name");
    if (!r.ok) return r;
    if (input.shippingFee < 0 || input.freeShippingAbove < 0) return fail("Amounts cannot be negative");
    d.settings = { ...input, deliveryPartners: input.deliveryPartners.map((p) => p.trim()).filter(Boolean) };
    log(d, actor, "Updated settings", "Settings", "Store settings saved");
    return ok(undefined);
  });
}

/* ------------------------------------------------------------------ */
/* Customer side (shop)                                                */
/* ------------------------------------------------------------------ */

function currentCustomer(d: CommerceState) {
  const customer = d.customers.find((c) => c.id === d.session.customerId);
  return customer && !customer.blocked ? customer : null;
}

export function customerLogin(email: string, password: string): Result<Customer> {
  const customer = getState().customers.find(
    (c) => c.email === email.trim().toLowerCase(),
  );
  if (!customer || customer.password !== password) return fail("Wrong email or password");
  if (customer.blocked) return fail("This account is blocked. Please contact support.");
  mutate((d) => {
    d.session.customerId = customer.id;
  });
  return ok(customer);
}

export function customerRegister(input: { name: string; email: string; phone: string; password: string }): Result<Customer> {
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim()) return fail("Enter your name");
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email");
  if (!/^\d{10}$/.test(input.phone.trim())) return fail("Enter a 10 digit mobile number");
  if (input.password.length < 6) return fail("Password must be at least 6 characters");
  if (getState().customers.some((c) => c.email === email)) return fail("An account with this email already exists. Sign in instead.");
  const customer: Customer = {
    id: uid("cust"),
    name: input.name.trim(),
    email,
    phone: input.phone.trim(),
    password: input.password,
    addresses: [],
    blocked: false,
    createdAt: nowIso(),
  };
  mutate((d) => {
    d.customers.unshift(customer);
    d.session.customerId = customer.id;
    log(d, { name: customer.name, role: "CUSTOMER" }, "Registered", "Customer", email);
  });
  return ok(customer);
}

export function customerLogout() {
  mutate((d) => {
    d.session.customerId = null;
  });
}

export function updateCustomerProfile(input: { name: string; phone: string }): Result {
  const me = currentCustomer(getState());
  if (!me) return fail("Please sign in again");
  if (!input.name.trim()) return fail("Enter your name");
  if (!/^\d{10}$/.test(input.phone.trim())) return fail("Enter a 10 digit mobile number");
  mutate((d) => {
    const c = d.customers.find((x) => x.id === me.id)!;
    c.name = input.name.trim();
    c.phone = input.phone.trim();
  });
  return ok(undefined);
}

export function changeCustomerPassword(current: string, next: string): Result {
  const me = currentCustomer(getState());
  if (!me) return fail("Please sign in again");
  if (me.password !== current) return fail("Current password is wrong");
  if (next.length < 6) return fail("New password must be at least 6 characters");
  mutate((d) => {
    d.customers.find((x) => x.id === me.id)!.password = next;
  });
  return ok(undefined);
}

export function saveCustomerAddress(input: Omit<SavedAddress, "id">, id?: string): Result<SavedAddress> {
  const me = currentCustomer(getState());
  if (!me) return fail("Please sign in again");
  for (const [v, l] of [[input.name, "Name"], [input.line1, "Address"], [input.city, "City"], [input.state, "State"]] as const) {
    const r = requireText(v, l);
    if (!r.ok) return r;
  }
  if (!/^\d{6}$/.test(input.pincode.trim())) return fail("Enter a 6 digit pincode");
  if (!/^\d{10}$/.test(input.phone.trim())) return fail("Enter a 10 digit mobile number");
  let saved: SavedAddress | null = null;
  mutate((d) => {
    const c = d.customers.find((x) => x.id === me.id)!;
    if (input.isDefault || c.addresses.length === 0) c.addresses.forEach((a) => (a.isDefault = false));
    if (id) {
      const a = c.addresses.find((x) => x.id === id);
      if (a) {
        Object.assign(a, input);
        saved = a;
      }
    } else {
      saved = { ...input, isDefault: input.isDefault || c.addresses.length === 0, id: uid("addr") };
      c.addresses.push(saved);
    }
  });
  return saved ? ok(saved) : fail("Address not found");
}

export function deleteCustomerAddress(id: string): Result {
  const me = currentCustomer(getState());
  if (!me) return fail("Please sign in again");
  mutate((d) => {
    const c = d.customers.find((x) => x.id === me.id)!;
    c.addresses = c.addresses.filter((a) => a.id !== id);
    if (c.addresses.length && !c.addresses.some((a) => a.isDefault)) c.addresses[0].isDefault = true;
  });
  return ok(undefined);
}

/** Checkout. Works for guests and signed-in customers. */
export function placeOrder(input: Omit<ops.OnlineOrderInput, "customerId">): Result<Order> {
  let outcome: Result<Order> = fail("Could not place the order");
  try {
    mutate((d) => {
      const me = currentCustomer(d);
      outcome = ops.placeOnlineOrder(
        d,
        { ...input, customerId: me?.id ?? null },
        { name: input.customer.name || "Guest", role: "CUSTOMER" },
      );
      if (!outcome.ok) throw new AbortChange();
    });
  } catch (error) {
    if (!(error instanceof AbortChange)) throw error;
  }
  const placed: Result<Order> = outcome;
  if (placed.ok) emitOrderEvent("ORDER_PLACED", placed.data.id);
  return outcome;
}

/** Customers may cancel their own order until it is shipped. */
export function customerCancelOrder(orderId: string, reason: string): Result<Order> {
  let outcome: Result<Order> = fail("Could not cancel the order");
  try {
    mutate((d) => {
      const me = currentCustomer(d);
      const order = d.orders.find((o) => o.id === orderId);
      if (!me || !order || order.customerId !== me.id) {
        outcome = fail("Order not found");
        throw new AbortChange();
      }
      if (!["PLACED", "CONFIRMED", "PACKED"].includes(order.status)) {
        outcome = fail("This order has already shipped and cannot be cancelled");
        throw new AbortChange();
      }
      outcome = ops.setOrderStatus(d, orderId, "CANCELLED", reason || "Cancelled by customer", { name: me.name, role: "CUSTOMER" });
      if (!outcome.ok) throw new AbortChange();
    });
  } catch (error) {
    if (!(error instanceof AbortChange)) throw error;
  }
  const cancelled: Result<Order> = outcome;
  if (cancelled.ok) emitOrderEvent("ORDER_CANCELLED", orderId);
  return outcome;
}

export function checkCoupon(code: string, subtotal: number) {
  return ops.couponDiscount(getState(), code, subtotal);
}

/** Public tracking: order number plus the phone or email used. */
export function findOrderForTracking(orderNumber: string, contact: string): Result<Order> {
  const value = contact.trim().toLowerCase();
  const order = getState().orders.find(
    (o) => o.orderNumber.toLowerCase() === orderNumber.trim().toLowerCase() && o.channel === "ONLINE",
  );
  if (!order || (order.customer.phone !== value && order.customer.email.toLowerCase() !== value))
    return fail("No order matches this order number and phone / email");
  return ok(order);
}

/* ------------------------------------------------------------------ */
/* Online payments                                                     */
/* ------------------------------------------------------------------ */

/**
 * Save a verified gateway payment on an order. Call only after the server
 * route has verified the payment with the gateway.
 */
export function recordOnlinePayment(orderId: string, payment: Omit<OrderPayment, "paidAt">): Result<Order> {
  let outcome: Result<Order> = fail("Order not found");
  mutate((d) => {
    const order = d.orders.find((o) => o.id === orderId);
    if (!order) return;
    if (order.paymentStatus === "PAID") {
      outcome = ok(order);
      return;
    }
    const at = nowIso();
    order.paymentStatus = "PAID";
    order.payment = { ...payment, paidAt: at };
    order.statusHistory.push({
      status: order.status,
      note: `Paid online via ${payment.provider} (${payment.providerPaymentId || payment.providerOrderId})`,
      by: order.customer.name || "Customer",
      at,
    });
    log(d, { name: order.customer.name || "Customer", role: "CUSTOMER" }, "Paid online", "Order", `${order.orderNumber} via ${payment.provider}`);
    outcome = ok(order);
  });
  const paid: Result<Order> = outcome;
  if (paid.ok) emitOrderEvent("PAYMENT_RECEIVED", orderId);
  return outcome;
}

/** Remember the gateway order id before sending the customer to pay. */
export function attachPaymentAttempt(orderId: string, payment: Omit<OrderPayment, "paidAt" | "providerPaymentId">): Result {
  let outcome: Result = fail("Order not found");
  mutate((d) => {
    const order = d.orders.find((o) => o.id === orderId);
    if (!order) return;
    order.payment = { ...payment, providerPaymentId: "", paidAt: null };
    outcome = ok(undefined);
  });
  return outcome;
}

export function markPaymentFailed(orderId: string, reason: string): Result {
  let outcome: Result = fail("Order not found");
  mutate((d) => {
    const order = d.orders.find((o) => o.id === orderId);
    if (!order || order.paymentStatus === "PAID") return;
    order.paymentStatus = "FAILED";
    order.statusHistory.push({ status: order.status, note: `Online payment failed: ${reason}`, by: "Payment gateway", at: nowIso() });
    outcome = ok(undefined);
  });
  return outcome;
}

export function savePaymentSettings(input: PaymentSettings): Result {
  return staffAction("payments", (d, actor) => {
    d.payments = structuredClone(input);
    log(d, actor, "Updated payment gateways", "Settings", input.gateways.filter((g) => g.enabled).map((g) => g.key).join(", ") || "none enabled");
    return ok(undefined);
  });
}

/* ------------------------------------------------------------------ */
/* WhatsApp                                                            */
/* ------------------------------------------------------------------ */

export function saveWhatsAppSettings(input: WhatsAppSettings): Result {
  return staffAction("whatsapp", (d, actor) => {
    d.whatsapp.settings = structuredClone(input);
    log(d, actor, "Updated WhatsApp settings", "Settings", input.enabled ? "enabled" : "disabled");
    return ok(undefined);
  });
}

export function saveWhatsAppTemplates(templates: WaTemplate[]): Result {
  return staffAction("whatsapp", (d, actor) => {
    d.whatsapp.templates = structuredClone(templates);
    log(d, actor, "Synced WhatsApp templates", "WhatsApp", `${templates.length} templates`);
    return ok(undefined);
  });
}

/** Digits only with country code. 10-digit Indian numbers get 91 in front. */
export function normalizeWaPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

/** Find or create the chat for a phone number. */
export function ensureWaConversation(phone: string, name: string, customerId: string | null = null): WaConversation {
  const number = normalizeWaPhone(phone);
  let found: WaConversation | undefined = getState().whatsapp.conversations.find((c) => c.phone === number);
  if (found) return found;
  mutate((d) => {
    found = d.whatsapp.conversations.find((c) => c.phone === number);
    if (found) return;
    const customer = customerId
      ? d.customers.find((c) => c.id === customerId)
      : d.customers.find((c) => normalizeWaPhone(c.phone) === number);
    found = {
      id: uid("wa-c"),
      phone: number,
      name: name || customer?.name || `+${number}`,
      customerId: customer?.id ?? null,
      lastMessageAt: nowIso(),
      lastInboundAt: null,
      unread: 0,
    };
    d.whatsapp.conversations.unshift(found);
  });
  return found!;
}

/** Save a message (sent, failed or received) in its chat. */
export function recordWaMessage(input: Omit<WaMessage, "id" | "at"> & { at?: string }): WaMessage {
  const message: WaMessage = { ...input, id: uid("wa-m"), at: input.at ?? nowIso() };
  mutate((d) => {
    d.whatsapp.messages.push(message);
    const chat = d.whatsapp.conversations.find((c) => c.id === message.conversationId);
    if (chat) {
      chat.lastMessageAt = message.at;
      if (message.direction === "IN") {
        chat.lastInboundAt = message.at;
        chat.unread += 1;
      }
    }
  });
  return message;
}

export function updateWaMessageStatus(id: string, status: WaMessage["status"], error = "") {
  mutate((d) => {
    const m = d.whatsapp.messages.find((x) => x.id === id);
    if (m) {
      m.status = status;
      m.error = error;
    }
  });
}

export function markWaConversationRead(conversationId: string) {
  mutate((d) => {
    const chat = d.whatsapp.conversations.find((c) => c.id === conversationId);
    if (chat) chat.unread = 0;
  });
}

/* ------------------------------------------------------------------ */
/* Website content                                                     */
/* ------------------------------------------------------------------ */

export function saveHomeSections(sections: HomeSection[]): Result {
  return staffAction("website", (d, actor) => {
    d.content.homeSections = structuredClone(sections);
    log(d, actor, "Updated home page", "Website", `${sections.filter((s) => s.enabled).length} visible sections`);
    return ok(undefined);
  });
}

export function savePopup(popup: PopupConfig): Result {
  return staffAction("website", (d, actor) => {
    d.content.popup = structuredClone(popup);
    log(d, actor, "Updated popup", "Website", popup.enabled ? popup.title : "turned off");
    return ok(undefined);
  });
}

export function saveAnnouncement(bar: AnnouncementBar): Result {
  return staffAction("website", (d, actor) => {
    d.content.announcement = structuredClone(bar);
    log(d, actor, "Updated announcement bar", "Website", bar.enabled ? bar.text : "turned off");
    return ok(undefined);
  });
}

export function saveSocialLinks(links: SocialLinks): Result {
  return staffAction("website", (d, actor) => {
    d.content.social = structuredClone(links);
    log(d, actor, "Updated social links", "Website", "");
    return ok(undefined);
  });
}

/** Paths the storefront already uses, so a page cannot take them over. */
const RESERVED_SLUGS = [
  "admin", "api", "account", "accessories", "blog", "brands", "cart", "categories", "checkout",
  "collections", "contact", "find-your-ride", "order-success", "products", "service", "shop-by-age",
  "test-ride", "track-order", "wishlist", "sitemap.xml", "robots.txt",
];

export function savePage(input: Omit<CmsPage, "id" | "createdAt" | "updatedAt">, id?: string): Result<CmsPage> {
  return staffAction("pages", (d, actor) => {
    const titleCheck = requireText(input.title, "Title");
    if (!titleCheck.ok) return titleCheck;
    const slug = slugify(input.slug || input.title);
    if (!slug) return fail("Enter a page address (slug)");
    if (RESERVED_SLUGS.includes(slug)) return fail(`"/${slug}" is already used by the shop. Choose another address.`);
    if (d.content.pages.some((p) => p.slug === slug && p.id !== id)) return fail("Another page already uses this address");
    const at = nowIso();
    const existing = id ? d.content.pages.find((p) => p.id === id) : undefined;
    if (id && !existing) return fail("Page not found");
    const page: CmsPage = {
      ...structuredClone(input),
      slug,
      id: existing?.id ?? uid("page"),
      createdAt: existing?.createdAt ?? at,
      updatedAt: at,
    };
    if (existing) Object.assign(existing, page);
    else d.content.pages.push(page);
    log(d, actor, existing ? "Updated page" : "Created page", "Page", page.title);
    return ok(page);
  });
}

export function deletePage(id: string): Result {
  return staffAction("pages", (d, actor) => {
    const page = d.content.pages.find((p) => p.id === id);
    if (!page) return fail("Page not found");
    d.content.pages = d.content.pages.filter((p) => p.id !== id);
    log(d, actor, "Deleted page", "Page", page.title);
    return ok(undefined);
  });
}

export function saveBlogPost(input: Omit<BlogPost, "id" | "createdAt" | "updatedAt">, id?: string): Result<BlogPost> {
  return staffAction("blog", (d, actor) => {
    const titleCheck = requireText(input.title, "Title");
    if (!titleCheck.ok) return titleCheck;
    const slug = slugify(input.slug || input.title);
    if (!slug) return fail("Enter a post address (slug)");
    if (d.content.blogPosts.some((p) => p.slug === slug && p.id !== id)) return fail("Another post already uses this address");
    const at = nowIso();
    const existing = id ? d.content.blogPosts.find((p) => p.id === id) : undefined;
    if (id && !existing) return fail("Post not found");
    const post: BlogPost = {
      ...structuredClone(input),
      slug,
      publishedAt: input.publishedAt || at,
      id: existing?.id ?? uid("post"),
      createdAt: existing?.createdAt ?? at,
      updatedAt: at,
    };
    if (existing) Object.assign(existing, post);
    else d.content.blogPosts.unshift(post);
    log(d, actor, existing ? "Updated blog post" : "Created blog post", "Blog", post.title);
    return ok(post);
  });
}

export function deleteBlogPost(id: string): Result {
  return staffAction("blog", (d, actor) => {
    const post = d.content.blogPosts.find((p) => p.id === id);
    if (!post) return fail("Post not found");
    d.content.blogPosts = d.content.blogPosts.filter((p) => p.id !== id);
    log(d, actor, "Deleted blog post", "Blog", post.title);
    return ok(undefined);
  });
}

export function saveSeoSettings(input: SeoSettings): Result {
  return staffAction("seo", (d, actor) => {
    d.content.seo = structuredClone(input);
    log(d, actor, "Updated SEO settings", "SEO", "");
    return ok(undefined);
  });
}

/** SEO for a product, category or brand. */
export function saveEntitySeo(kind: "product" | "category" | "brand", id: string, seo: SeoMeta): Result {
  return staffAction("seo", (d, actor) => {
    const list = kind === "product" ? d.products : kind === "category" ? d.categories : d.brands;
    const item = (list as { id: string; name: string; seo?: SeoMeta }[]).find((x) => x.id === id);
    if (!item) return fail("Not found");
    item.seo = structuredClone(seo);
    log(d, actor, "Updated SEO", kind, item.name);
    return ok(undefined);
  });
}

export type { PaymentMethod };
