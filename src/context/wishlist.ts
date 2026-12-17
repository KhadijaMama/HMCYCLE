"use client";

/** Saved products (wishlist), kept in this browser. */

import { useCallback, useSyncExternalStore } from "react";

const KEY = "hmcycle-wishlist";
const listeners = new Set<() => void>();
let cache: string[] | null = null;
const EMPTY: string[] = [];

function read(): string[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    cache = [];
  }
  return cache!;
}

function write(ids: string[]) {
  cache = ids;
  localStorage.setItem(KEY, JSON.stringify(ids));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useWishlist() {
  const ids = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((productId: string) => {
    const current = read();
    write(current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId]);
  }, []);
  const has = useCallback((productId: string) => ids.includes(productId), [ids]);
  return { ids, has, toggle, count: ids.length };
}
