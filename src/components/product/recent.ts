"use client";

/** Recently viewed product ids, newest first, kept in this browser. */

import { useCallback, useSyncExternalStore } from "react";

const KEY = "hmcycle-recent";
const MAX = 8;
const EMPTY: string[] = [];
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    cache = [];
  }
  return cache!;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRecentlyViewed() {
  const ids = useSyncExternalStore(subscribe, read, () => EMPTY);
  const remember = useCallback((productId: string) => {
    const next = [productId, ...read().filter((id) => id !== productId)].slice(0, MAX);
    if (next.join() === read().join()) return;
    cache = next;
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage blocked: keep it in memory only.
    }
    listeners.forEach((l) => l());
  }, []);
  return { ids, remember };
}
