import type {
  LocationType,
  WaEvent,
  ModuleKey,
  MovementType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
  Role,
} from "./types";

export type Tone = "gray" | "green" | "amber" | "red" | "blue" | "violet" | "lime";

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  PLACED: { label: "Placed", tone: "blue" },
  CONFIRMED: { label: "Confirmed", tone: "violet" },
  PACKED: { label: "Packed", tone: "amber" },
  SHIPPED: { label: "Shipped", tone: "blue" },
  OUT_FOR_DELIVERY: { label: "Out for delivery", tone: "amber" },
  DELIVERED: { label: "Delivered", tone: "green" },
  CANCELLED: { label: "Cancelled", tone: "red" },
  RETURNED: { label: "Returned", tone: "gray" },
};

/** The happy path shown as a progress bar to customers. */
export const ORDER_PROGRESS: OrderStatus[] = [
  "PLACED",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "Pending", tone: "amber" },
  PAID: { label: "Paid", tone: "green" },
  REFUNDED: { label: "Refunded", tone: "gray" },
  FAILED: { label: "Failed", tone: "red" },
};

export const PAYMENT_METHOD: Record<PaymentMethod, string> = {
  COD: "Cash on Delivery",
  ONLINE: "Online Payment",
  EMI: "EMI",
  CASH: "Cash",
  UPI: "UPI",
  CARD: "Card",
  RAZORPAY: "Razorpay",
  STRIPE: "Stripe",
  PAYPAL: "PayPal",
};

export const PRODUCT_STATUS: Record<ProductStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Active", tone: "green" },
  DRAFT: { label: "Draft", tone: "amber" },
  ARCHIVED: { label: "Archived", tone: "gray" },
};

export const LOCATION_TYPE: Record<LocationType, { label: string; tone: Tone }> = {
  WAREHOUSE: { label: "Warehouse", tone: "blue" },
  GODOWN: { label: "Godown", tone: "violet" },
  SHOP: { label: "Shop", tone: "lime" },
};

export const MOVEMENT_TYPE: Record<MovementType, { label: string; tone: Tone }> = {
  STOCK_IN: { label: "Stock in", tone: "green" },
  SALE_ONLINE: { label: "Online sale", tone: "blue" },
  SALE_SHOP: { label: "Shop sale", tone: "lime" },
  TRANSFER_OUT: { label: "Transfer out", tone: "amber" },
  TRANSFER_IN: { label: "Transfer in", tone: "violet" },
  ADJUSTMENT: { label: "Adjustment", tone: "gray" },
  RETURN: { label: "Return", tone: "green" },
  CANCEL_RESTOCK: { label: "Cancel restock", tone: "green" },
};

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
};

export const MODULES: Record<ModuleKey, { label: string; href: string; group: string }> = {
  dashboard: { label: "Dashboard", href: "/admin", group: "Overview" },
  reports: { label: "Reports", href: "/admin/reports", group: "Overview" },
  orders: { label: "Online Orders", href: "/admin/orders", group: "Sales" },
  pos: { label: "Shop Billing (POS)", href: "/admin/pos", group: "Sales" },
  sales: { label: "Shop Sales", href: "/admin/sales", group: "Sales" },
  deliveries: { label: "Deliveries", href: "/admin/deliveries", group: "Sales" },
  customers: { label: "Customers", href: "/admin/customers", group: "Sales" },
  coupons: { label: "Coupons", href: "/admin/coupons", group: "Sales" },
  products: { label: "Products", href: "/admin/products", group: "Catalog" },
  categories: { label: "Categories", href: "/admin/categories", group: "Catalog" },
  brands: { label: "Brands", href: "/admin/brands", group: "Catalog" },
  inventory: { label: "Stock", href: "/admin/inventory", group: "Inventory" },
  locations: { label: "Warehouses & Floors", href: "/admin/locations", group: "Inventory" },
  staff: { label: "Admins & Staff", href: "/admin/staff", group: "Super Admin" },
  activity: { label: "Activity Log", href: "/admin/activity", group: "Super Admin" },
  website: { label: "Home Page Builder", href: "/admin/website", group: "Website" },
  pages: { label: "Pages", href: "/admin/pages", group: "Website" },
  blog: { label: "Blog", href: "/admin/blog", group: "Website" },
  seo: { label: "SEO & AEO", href: "/admin/seo", group: "Website" },
  whatsapp: { label: "WhatsApp", href: "/admin/whatsapp", group: "Integrations" },
  payments: { label: "Payment Gateways", href: "/admin/payments", group: "Integrations" },
  settings: { label: "Settings", href: "/admin/settings", group: "Super Admin" },
};

export const MODULE_GROUPS = ["Overview", "Sales", "Catalog", "Inventory", "Website", "Integrations", "Super Admin"];

export const WA_EVENT: Record<WaEvent, { label: string; hint: string }> = {
  ORDER_PLACED: { label: "Order placed", hint: "Right after the customer places an online order" },
  PAYMENT_RECEIVED: { label: "Payment received", hint: "When an online payment succeeds" },
  ORDER_CONFIRMED: { label: "Order confirmed", hint: "When staff confirm the order" },
  ORDER_SHIPPED: { label: "Order shipped", hint: "When the order is handed to the courier" },
  OUT_FOR_DELIVERY: { label: "Out for delivery", hint: "On the day of delivery" },
  ORDER_DELIVERED: { label: "Delivered", hint: "After delivery, a thank-you and review request" },
  ORDER_CANCELLED: { label: "Order cancelled", hint: "When the order is cancelled" },
};

/** Placeholders usable in WhatsApp automation parameters. */
export const WA_PLACEHOLDERS: { token: string; label: string }[] = [
  { token: "{customer_name}", label: "Customer name" },
  { token: "{order_number}", label: "Order number" },
  { token: "{order_total}", label: "Order total" },
  { token: "{item_count}", label: "Number of items" },
  { token: "{payment_method}", label: "Payment method" },
  { token: "{tracking_number}", label: "Tracking number" },
  { token: "{delivery_partner}", label: "Courier" },
  { token: "{expected_date}", label: "Expected delivery date" },
  { token: "{tracking_link}", label: "Tracking page link" },
  { token: "{store_name}", label: "Store name" },
  { token: "{store_phone}", label: "Store phone" },
];
