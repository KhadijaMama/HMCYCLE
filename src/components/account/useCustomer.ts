"use client";

import { useMemo } from "react";
import { useCommerce, useHydrated } from "@/commerce/store";

/** The signed-in shop customer, if any. */
export function useCustomer() {
  const state = useCommerce();
  const hydrated = useHydrated();
  const customer = useMemo(
    () =>
      state.customers.find((c) => c.id === state.session.customerId && !c.blocked) ??
      null,
    [state.customers, state.session.customerId],
  );
  return { hydrated, customer, state };
}
