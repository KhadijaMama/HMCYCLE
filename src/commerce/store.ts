"use client";

/**
 * Browser-side sample-data store.
 *
 * State lives in localStorage so the demo behaves like a real system:
 * a sale in the admin POS lowers stock, an order placed on the shop shows
 * up in the admin panel, and the customer can track it. Open tabs stay in
 * sync through the `storage` event.
 *
 * When the real backend is ready, replace `mutate` calls in actions.ts
 * with API requests and load state from the API instead of localStorage.
 */

import { useSyncExternalStore } from "react";
import { createSeedState, SEED_VERSION } from "./seed";
import type { CommerceState } from "./types";

const STORAGE_KEY = "hmcycle-commerce-demo";

const EMPTY_STATE: CommerceState = {
  version: SEED_VERSION,
  staff: [],
  categories: [],
  brands: [],
  products: [],
  locations: [],
  floors: [],
  stock: [],
  movements: [],
  orders: [],
  customers: [],
  coupons: [],
  settings: {
    storeName: "HM Cycle",
    supportPhone: "",
    supportEmail: "",
    gstin: "",
    address: "",
    shippingFee: 0,
    freeShippingAbove: 0,
    lowStockDefault: 3,
    orderPrefix: "ORD",
    invoicePrefix: "INV",
    deliveryPartners: [],
  },
  content: {
    announcement: { enabled: false, text: "", link: "" },
    homeSections: [],
    popup: {
      enabled: false,
      image: "",
      eyebrow: "",
      title: "",
      text: "",
      couponCode: "",
      buttonLabel: "",
      buttonHref: "",
      delaySeconds: 5,
      frequency: "session",
      showOn: "home",
    },
    pages: [],
    blogPosts: [],
    seo: {
      siteName: "HM Cycle",
      titleTemplate: "%s | HM Cycle",
      defaultTitle: "HM Cycle",
      defaultDescription: "",
      defaultKeywords: "",
      ogImage: "",
      siteUrl: "",
      googleVerification: "",
      routes: {},
    },
    social: { instagram: "", facebook: "", youtube: "", whatsapp: "" },
  },
  payments: { codEnabled: true, codMaxAmount: 0, gateways: [] },
  whatsapp: {
    settings: {
      enabled: false,
      simulate: true,
      displayPhone: "",
      phoneNumberId: "",
      businessAccountId: "",
      apiVersion: "v23.0",
      defaultLanguage: "en",
      automations: [],
    },
    templates: [],
    conversations: [],
    messages: [],
  },
  activity: [],
  counters: { order: 0, invoice: 0, tracking: 0 },
  session: { staffId: null, customerId: null },
};

let state: CommerceState | null = null;
const listeners = new Set<() => void>();

function load(): CommerceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CommerceState;
      if (parsed.version === SEED_VERSION) return parsed;
    }
  } catch {
    // Corrupt data: fall through and reseed.
  }
  const seeded = createSeedState();
  persist(seeded);
  return seeded;
}

function persist(next: CommerceState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function getState(): CommerceState {
  if (typeof window === "undefined") return EMPTY_STATE;
  if (!state) state = load();
  return state;
}

/**
 * Apply a change to a copy of the state and save it. The callback may
 * mutate the draft freely; its return value is passed back to the caller.
 */
export function mutate<T>(recipe: (draft: CommerceState) => T): T {
  const draft = structuredClone(getState());
  const result = recipe(draft);
  state = draft;
  persist(draft);
  emit();
  return result;
}

/** Wipe everything and reload the original sample data. */
export function resetDemoData() {
  const session = getState().session;
  state = { ...createSeedState(), session };
  persist(state);
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    state = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Read the whole store. The returned object only changes when data
 * changes, so derive lists with useMemo in components.
 */
export function useCommerce(): CommerceState {
  return useSyncExternalStore(subscribe, getState, () => EMPTY_STATE);
}

const noopSubscribe = () => () => {};

/** False during server render and hydration, true once in the browser. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
