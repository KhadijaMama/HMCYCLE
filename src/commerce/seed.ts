/**
 * Sample data for the demo. Stock, orders and shop sales are created
 * through the same rules as live actions (ops.ts), so every number adds
 * up: movements explain each stock level, and cancelled orders are back
 * on the shelf.
 */

import { mockCategories, mockProducts } from "@/lib/mock-data";
import { BRANDS } from "@/lib/site-config";
import { CATEGORY_IMAGES, PRODUCT_IMAGES } from "@/lib/images";
import {
  addTrackingEvent,
  assignDelivery,
  changeStock,
  createShopSale,
  placeOnlineOrder,
  setOrderStatus,
} from "./ops";
import { createSeedContent } from "./seed-content";
import { createSeedPayments, createSeedWhatsApp } from "./seed-integrations";
import type {
  Actor,
  Category,
  CommerceState,
  Customer,
  Floor,
  Location,
  ModuleKey,
  OrderStatus,
  PaymentMethod,
  Product,
  StaffUser,
} from "./types";

/** Bump this when the data shape changes so browsers reseed. */
export const SEED_VERSION = 3;

export const ALL_MODULES: ModuleKey[] = [
  "dashboard",
  "products",
  "categories",
  "brands",
  "inventory",
  "locations",
  "orders",
  "deliveries",
  "pos",
  "sales",
  "customers",
  "coupons",
  "reports",
  "staff",
  "settings",
  "activity",
  "website",
  "pages",
  "blog",
  "seo",
  "payments",
  "whatsapp",
];

/** Small seeded random generator so the sample data is the same every time. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeedState(): CommerceState {
  const random = rng(20261217);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  const between = (min: number, max: number) =>
    min + Math.floor(random() * (max - min + 1));

  const now = Date.now();
  const DAY = 86_400_000;
  const at = (daysAgo: number, hour = 11, minute = 0) => {
    const date = new Date(now - daysAgo * DAY);
    date.setHours(hour, minute, 0, 0);
    return date.toISOString();
  };

  const staff: StaffUser[] = [
    {
      id: "staff-super",
      name: "Harsh Mehta",
      email: "superadmin@hmcycle.com",
      phone: "9876500001",
      password: "super123",
      role: "SUPER_ADMIN",
      modules: ALL_MODULES,
      locationIds: [],
      active: true,
      createdAt: at(120),
      lastLoginAt: null,
    },
    {
      id: "staff-admin",
      name: "Priya Shah",
      email: "admin@hmcycle.com",
      phone: "9876500002",
      password: "admin123",
      role: "ADMIN",
      modules: ALL_MODULES.filter(
        (m) => !["staff", "settings", "activity"].includes(m),
      ),
      locationIds: [],
      active: true,
      createdAt: at(100),
      lastLoginAt: null,
    },
    {
      id: "staff-store",
      name: "Rakesh Patel",
      email: "store@hmcycle.com",
      phone: "9876500003",
      password: "store123",
      role: "ADMIN",
      modules: ["dashboard", "pos", "sales", "inventory", "customers", "orders"],
      locationIds: ["loc-showroom"],
      active: true,
      createdAt: at(80),
      lastLoginAt: null,
    },
    {
      id: "staff-warehouse",
      name: "Imran Khan",
      email: "warehouse@hmcycle.com",
      phone: "9876500004",
      password: "warehouse123",
      role: "ADMIN",
      modules: ["dashboard", "inventory", "orders", "deliveries"],
      locationIds: ["loc-warehouse", "loc-godown"],
      active: true,
      createdAt: at(80),
      lastLoginAt: null,
    },
  ];

  const categories: Category[] = [
    ...mockCategories.map((c, i) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description ?? "",
      image: CATEGORY_IMAGES[c.slug] ?? c.image ?? "",
      parentId: null,
      active: true,
      sortOrder: i + 1,
    })),
    {
      id: "cat-hybrid",
      name: "Hybrid Bikes",
      slug: "hybrid-bikes",
      description: "One bike for city roads and light trails",
      image: CATEGORY_IMAGES["hybrid-bikes"],
      parentId: null,
      active: true,
      sortOrder: 6,
    },
    {
      id: "cat-helmets",
      name: "Helmets",
      slug: "helmets",
      description: "Certified helmets for kids and adults",
      image: CATEGORY_IMAGES.helmets,
      parentId: "cat-accessories",
      active: true,
      sortOrder: 7,
    },
    {
      id: "cat-locks-lights",
      name: "Locks & Lights",
      slug: "locks-lights",
      description: "Stay safe and secure on every ride",
      image: CATEGORY_IMAGES["locks-lights"],
      parentId: "cat-accessories",
      active: true,
      sortOrder: 8,
    },
  ];

  const brands = BRANDS.map((b) => ({
    id: `brand-${b.slug}`,
    name: b.name,
    slug: b.slug,
    logo: b.logo ?? "",
    description: b.description,
    active: true,
  }));
  const brandId = (name: string | null) =>
    brands.find((b) => b.name === name)?.id ?? brands[0].id;

  const catCode: Record<string, string> = {
    "cat-mountain": "MTB",
    "cat-road": "RD",
    "cat-kids": "KID",
    "cat-electric": "EB",
    "cat-accessories": "ACC",
  };

  // Sample catalog: the shared mock products plus two extra accessories.
  const sourceProducts = [
    ...mockProducts,
    {
      ...mockProducts.find((m) => m.id === "prod-8")!,
      id: "prod-18",
      name: "HM Steel U-Lock with 2 Keys",
      slug: "hm-steel-u-lock",
      description: "Hardened steel U-lock with anti-pick cylinder and frame mount. Keeps your ride safe outside the office or college.",
      price: 899,
      comparePrice: 1199,
      isFeatured: false,
      isNew: true,
      isTopRated: false,
      isBudget: true,
    },
    {
      ...mockProducts.find((m) => m.id === "prod-8")!,
      id: "prod-19",
      name: "HM USB Rechargeable Front & Rear Light Set",
      slug: "hm-usb-light-set",
      description: "Bright 300 lumen front light and red rear light, USB-C charging, 4 modes and weatherproof body for night rides.",
      price: 1299,
      comparePrice: 1699,
      isFeatured: true,
      isNew: false,
      isTopRated: true,
      isBudget: false,
    },
  ];
  /** Sample products moved into the more specific categories. */
  const categoryOverride: Record<string, string> = {
    "prod-8": "cat-helmets",
    "prod-18": "cat-locks-lights",
    "prod-19": "cat-locks-lights",
    "prod-10": "cat-hybrid",
    "prod-13": "cat-hybrid",
  };

  const products: Product[] = sourceProducts.map((p, i) => {
    const isAccessory = p.category.id === "cat-accessories";
    const isElectric = p.category.id === "cat-electric";
    const wheel = p.name.match(/(\d{2})(?:\.5)?"/)?.[0] ?? "";
    const gears = p.name.match(/(\d+)[- ]Speed/i)?.[1];
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: `HMC-${catCode[p.category.id] ?? "GEN"}-${String(101 + i)}`,
      barcode: `890${String(4512000 + i * 37).padStart(10, "0")}`,
      categoryId: categoryOverride[p.id] ?? p.category.id,
      brandId: brandId(p.brand),
      description: p.description,
      price: p.price,
      mrp: p.comparePrice ?? Math.round((p.price * 1.15) / 100) * 100 - 1,
      costPrice: Math.round(p.price * 0.72),
      taxRate: isAccessory ? 18 : isElectric ? 5 : 12,
      images: PRODUCT_IMAGES[p.id] ?? p.images.map((img) => img.url),
      specs: {
        wheelSize: wheel,
        frameSize: isAccessory ? "" : p.ageMax && p.ageMax <= 12 ? "Kids" : "M (17\")",
        frameMaterial: isAccessory ? "" : p.price > 20000 ? "Alloy" : "Steel",
        gears: isAccessory ? "" : gears ? `${gears} speed` : p.name.includes("Single") ? "Single speed" : p.price > 15000 ? "21 speed" : "Single speed",
        brakeType: isAccessory ? "" : p.name.includes("Disc") || p.price > 15000 ? "Disc" : "V-brake",
        suspension: isAccessory ? "" : p.name.includes("Full Suspension") ? "Full" : p.category.id === "cat-mountain" ? "Front" : "None",
        color: pick(["Matte Black", "Red", "Blue", "Neon Green", "Grey", "White"]),
        weightKg: isAccessory ? "0.4" : String(between(9, 24)),
      },
      ageMin: p.ageMin,
      ageMax: p.ageMax,
      gender: "UNISEX",
      featured: p.isFeatured,
      isNew: p.isNew,
      topRated: p.isTopRated,
      budget: p.isBudget,
      lowStockThreshold: isAccessory ? 10 : 3,
      warrantyMonths: isAccessory ? 6 : isElectric ? 24 : 12,
      status: "ACTIVE",
      createdAt: at(60 - i),
      updatedAt: at(60 - i),
    };
  });

  const locations: Location[] = [
    {
      id: "loc-showroom",
      name: "Adajan Showroom",
      code: "ADJ",
      type: "SHOP",
      address: "Shree Complex, Adajan Gam Road, Adajan, 395009",
      city: "Surat",
      phone: "0261 400 1001",
      manager: "Rakesh Patel",
      active: true,
      allowOnline: false,
      priority: 3,
    },
    {
      id: "loc-branch",
      name: "Vesu Branch",
      code: "VES",
      type: "SHOP",
      address: "Shop 8, VIP Road, Vesu, 395007",
      city: "Surat",
      phone: "0261 400 1002",
      manager: "Neha Joshi",
      active: true,
      allowOnline: false,
      priority: 4,
    },
    {
      id: "loc-warehouse",
      name: "Sachin GIDC Warehouse",
      code: "WH1",
      type: "WAREHOUSE",
      address: "Plot 112, Road No. 3, Sachin GIDC, 394230",
      city: "Surat",
      phone: "0261 400 1003",
      manager: "Imran Khan",
      active: true,
      allowOnline: true,
      priority: 1,
    },
    {
      id: "loc-godown",
      name: "Udhna Godown",
      code: "GD1",
      type: "GODOWN",
      address: "Shed 21, Udhna Udyog Nagar, 394210",
      city: "Surat",
      phone: "0261 400 1004",
      manager: "Imran Khan",
      active: true,
      allowOnline: true,
      priority: 2,
    },
  ];

  const floors: Floor[] = [
    { id: "fl-shw-g", locationId: "loc-showroom", name: "Ground Floor · Kids & Accessories", code: "G", active: true },
    { id: "fl-shw-1", locationId: "loc-showroom", name: "First Floor · MTB & Road", code: "F1", active: true },
    { id: "fl-shw-2", locationId: "loc-showroom", name: "Second Floor · E-Bikes & Premium", code: "F2", active: true },
    { id: "fl-sat-g", locationId: "loc-branch", name: "Ground Floor", code: "G", active: true },
    { id: "fl-wh-a", locationId: "loc-warehouse", name: "Zone A · Bicycles", code: "A", active: true },
    { id: "fl-wh-b", locationId: "loc-warehouse", name: "Zone B · Accessories", code: "B", active: true },
    { id: "fl-gd-g", locationId: "loc-godown", name: "Ground Floor · Boxed Stock", code: "G", active: true },
    { id: "fl-gd-m", locationId: "loc-godown", name: "Mezzanine · Spares", code: "M", active: true },
  ];

  const customers: Customer[] = [
    ["Aarav Sharma", "customer@hmcycle.com", "9898011111", "Surat", "Gujarat", "395009", "B-12 Shanti Apartments, Adajan"],
    ["Diya Patel", "diya.patel@example.com", "9898022222", "Surat", "Gujarat", "395007", "45 Green Park Society, Vesu"],
    ["Rohan Verma", "rohan.verma@example.com", "9898033333", "Surat", "Gujarat", "395006", "7 Akshar Avenue, Varachha Road"],
    ["Ananya Iyer", "ananya.iyer@example.com", "9898044444", "Surat", "Gujarat", "395001", "302 Riverview, Athwa Lines"],
    ["Kabir Singh", "kabir.singh@example.com", "9898055555", "Navsari", "Gujarat", "396445", "C-9 Pride Residency, Lunsikui"],
    ["Meera Desai", "meera.desai@example.com", "9898066666", "Mumbai", "Maharashtra", "400053", "18 Sea Breeze, Andheri West"],
  ].map(([name, email, phone, city, state, pincode, line1], i) => ({
    id: `cust-${i + 1}`,
    name,
    email,
    phone,
    password: "customer123",
    addresses: [
      {
        id: `addr-${i + 1}`,
        label: "Home",
        isDefault: true,
        name,
        phone,
        line1,
        city,
        state,
        pincode,
      },
    ],
    blocked: false,
    createdAt: at(90 - i * 9),
  }));

  const d: CommerceState = {
    version: SEED_VERSION,
    staff,
    categories,
    brands,
    products,
    locations,
    floors,
    stock: [],
    movements: [],
    orders: [],
    customers,
    coupons: [
      {
        id: "cpn-welcome",
        code: "WELCOME10",
        description: "10% off your first ride (up to ₹1,500)",
        type: "PERCENT",
        value: 10,
        minOrder: 3000,
        maxDiscount: 1500,
        validFrom: at(60, 0),
        validTo: at(-120, 23),
        usageLimit: null,
        used: 0,
        active: true,
      },
      {
        id: "cpn-flat500",
        code: "FLAT500",
        description: "₹500 off orders above ₹10,000",
        type: "FLAT",
        value: 500,
        minOrder: 10000,
        maxDiscount: null,
        validFrom: at(60, 0),
        validTo: at(-60, 23),
        usageLimit: 200,
        used: 0,
        active: true,
      },
      {
        id: "cpn-kids15",
        code: "KIDS15",
        description: "15% off kids bikes (Children's Day offer)",
        type: "PERCENT",
        value: 15,
        minOrder: 2500,
        maxDiscount: 1200,
        validFrom: at(45, 0),
        validTo: at(20, 23),
        usageLimit: 100,
        used: 0,
        active: false,
      },
    ],
    settings: {
      storeName: "HM Cycle",
      supportPhone: "+91 98765 00000",
      supportEmail: "support@hmcycle.com",
      gstin: "24ABCDE1234F1Z5",
      address: "Shree Complex, Adajan Gam Road, Adajan, Surat, Gujarat 395009",
      shippingFee: 199,
      freeShippingAbove: 7499,
      lowStockDefault: 3,
      orderPrefix: "ORD",
      invoicePrefix: "INV",
      deliveryPartners: ["HM Fleet (Surat)", "Delhivery", "Shiprocket", "Blue Dart"],
    },
    content: createSeedContent(at),
    payments: createSeedPayments(),
    whatsapp: createSeedWhatsApp(at),
    activity: [],
    counters: { order: 1040, invoice: 520, tracking: 4200 },
    session: { staffId: null, customerId: null },
  };

  const ACCESSORY_CATEGORIES = ["cat-accessories", "cat-helmets", "cat-locks-lights"];
  const isAccessoryProduct = (p: Product) => ACCESSORY_CATEGORIES.includes(p.categoryId);
  const system: Actor = { name: "System", role: "SYSTEM" };
  const superAdmin: Actor = { name: staff[0].name, role: "SUPER_ADMIN" };
  const storeStaff: Actor = { name: staff[2].name, role: "ADMIN" };
  const warehouseStaff: Actor = { name: staff[3].name, role: "ADMIN" };

  /* Opening stock: purchase orders received about 40 days ago. */
  products.forEach((p, i) => {
    if (p.id === "prod-9") return; // kept sold out on purpose
    const isAccessory = isAccessoryProduct(p);
    const isKids = p.categoryId === "cat-kids";
    const isPremium = p.categoryId === "cat-electric" || p.price > 30000;
    const showroomFloor = isAccessory || isKids ? "fl-shw-g" : isPremium ? "fl-shw-2" : "fl-shw-1";
    const plan: [string, number][] = isAccessory
      ? [["fl-shw-g", 15], ["fl-sat-g", 8], ["fl-wh-b", 40], ["fl-gd-m", 20]]
      : [
          [showroomFloor, between(3, 6)],
          ["fl-sat-g", between(1, 3)],
          ["fl-wh-a", between(8, 16)],
          ["fl-gd-g", between(4, 10)],
        ];
    plan.forEach(([floorId, qty], j) => {
      changeStock(d, {
        productId: p.id,
        floorId,
        delta: qty,
        type: "STOCK_IN",
        ref: `PO-2026-${String(301 + i).padStart(4, "0")}`,
        note: j === 0 ? "Opening stock" : "Supplier delivery",
        by: warehouseStaff.name,
        at: at(40, 10, j * 5),
      });
    });
  });

  /* A few transfers from godown to showroom. */
  [["prod-1", "fl-gd-g", "fl-shw-1", 2], ["prod-3", "fl-gd-g", "fl-shw-g", 3], ["prod-4", "fl-gd-g", "fl-shw-2", 1]].forEach(
    ([productId, from, to, qty], i) => {
      const ref = `TRF-${String(1001 + i)}`;
      const when = at(25 - i * 4, 15);
      const out = changeStock(d, { productId: productId as string, floorId: from as string, delta: -(qty as number), type: "TRANSFER_OUT", ref, note: "Restock showroom", by: warehouseStaff.name, at: when });
      if (out.ok)
        changeStock(d, { productId: productId as string, floorId: to as string, delta: qty as number, type: "TRANSFER_IN", ref, note: "Restock showroom", by: warehouseStaff.name, at: when });
    },
  );

  /* Online orders over the last 30 days, moved along to a believable status. */
  const sellable = products.filter((p) => p.id !== "prod-9");
  const flow: OrderStatus[] = ["CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"];
  const methods: PaymentMethod[] = ["COD", "ONLINE", "ONLINE", "EMI", "COD"];
  // The newest orders are left at each early stage so every screen has work in it.
  const recentSteps = [4, 3, 3, 2, 2, 1, 1, 0, 0];
  const total = 20 + recentSteps.length;
  for (let i = 0; i < total; i++) {
    const recent = i >= 20 ? i - 20 : -1;
    const daysAgo = recent >= 0 ? Math.max(0, 4 - Math.floor(recent / 2)) : Math.max(5, 30 - i - (i % 3 === 0 ? 0 : 1));
    const customer = i % 4 === 0 ? customers[0] : pick(customers);
    const address = customer.addresses[0];
    const lines = [{ productId: pick(sellable).id, qty: 1 }];
    if (random() > 0.6) {
      const extra = pick(products.filter(isAccessoryProduct));
      if (extra.id !== lines[0].productId) lines.push({ productId: extra.id, qty: between(1, 2) });
    }
    const placedAt = at(daysAgo, between(9, 21), between(0, 59));
    const res = placeOnlineOrder(
      d,
      {
        customerId: customer.id,
        customer: { name: customer.name, email: customer.email, phone: customer.phone },
        address,
        items: lines,
        couponCode: i % 7 === 2 ? "WELCOME10" : i % 9 === 4 ? "FLAT500" : "",
        paymentMethod: methods[i % methods.length],
      },
      { name: customer.name, role: "CUSTOMER" },
      placedAt,
    );
    if (!res.ok) continue;
    const order = res.data;

    // How far along: older orders are delivered, recent ones still moving.
    let steps = recent >= 0 ? recentSteps[recent] : daysAgo >= 7 ? 5 : 4;
    if (i === 6 || i === 17) {
      setOrderStatus(d, order.id, "CANCELLED", "Customer asked to cancel", superAdmin, at(daysAgo - 0.2, 12));
      continue;
    }
    const partner = pick(d.settings.deliveryPartners);
    for (let s = 0; s < steps; s++) {
      const status = flow[s];
      const gap = recent >= 0 ? DAY * 0.15 : DAY * 0.8;
      const when = new Date(Math.min(now - 60_000 * (steps - s), new Date(placedAt).getTime() + (s + 1) * gap)).toISOString();
      if (status === "SHIPPED") {
        assignDelivery(
          d,
          order.id,
          {
            partner,
            trackingNumber: "",
            agentName: partner === "HM Fleet" ? pick(["Suresh Yadav", "Mahesh Rathod", "Vijay Solanki"]) : "",
            agentPhone: partner === "HM Fleet" ? `98250${between(10000, 99999)}` : "",
            expectedDate: new Date(new Date(when).getTime() + 3 * DAY).toISOString().slice(0, 10),
          },
          warehouseStaff,
          when,
        );
      }
      const result = setOrderStatus(d, order.id, status, "", s < 3 ? warehouseStaff : system, when);
      if (!result.ok) {
        steps = s;
        break;
      }
      if (status === "SHIPPED") {
        addTrackingEvent(
          d,
          order.id,
          { title: "Reached sorting hub", location: `${order.shippingAddress?.city ?? ""} hub`, note: "" },
          system,
          new Date(new Date(when).getTime() + DAY * 0.4).toISOString(),
        );
      }
    }
    if (i === 3) setOrderStatus(d, order.id, "RETURNED", "Size did not fit", superAdmin, at(daysAgo - 4, 16));
  }

  /* Counter sales in the shops. */
  const shopFloors: Record<string, string[]> = {
    "loc-showroom": ["fl-shw-g", "fl-shw-1", "fl-shw-2"],
    "loc-branch": ["fl-sat-g"],
  };
  const walkIns = ["Walk-in Customer", "Jignesh Modi", "Pooja Trivedi", "Walk-in Customer", "Nikhil Rana", "Sneha Kapoor"];
  for (let i = 0; i < 20; i++) {
    const locationId = i % 3 === 0 ? "loc-branch" : "loc-showroom";
    const floorId = pick(shopFloors[locationId]);
    const onFloor = d.stock.filter((s) => s.floorId === floorId && s.qty > 0);
    if (onFloor.length === 0) continue;
    const line = pick(onFloor);
    const product = products.find((p) => p.id === line.productId)!;
    const name = pick(walkIns);
    createShopSale(
      d,
      {
        locationId,
        items: [{ productId: product.id, floorId, qty: 1, price: product.price }],
        customer: { name, email: "", phone: name.startsWith("Walk") ? "" : `99090${between(10000, 99999)}` },
        customerId: null,
        discount: random() > 0.7 ? Math.round(product.price * 0.05) : 0,
        paymentMethod: pick(["CASH", "UPI", "UPI", "CARD"] as PaymentMethod[]),
      },
      storeStaff,
      at(Math.max(0, 29 - Math.floor(i * 1.5)), between(10, 20), between(0, 59)),
    );
  }

  d.movements.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  d.activity.sort((a, b) => b.at.localeCompare(a.at));
  d.activity.push({
    id: "log-seed",
    userName: system.name,
    role: "SYSTEM",
    action: "Loaded sample data",
    entity: "System",
    details: `${products.length} products, ${locations.length} locations`,
    at: at(120),
  });
  return d;
}
