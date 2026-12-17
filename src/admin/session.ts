"use client";

import { useMemo } from "react";
import { allowedLocationIds, canAccess } from "@/commerce/permissions";
import { useCommerce, useHydrated } from "@/commerce/store";
import type { ModuleKey } from "@/commerce/types";

/** The signed-in staff member and what they may do. */
export function useStaffSession() {
  const state = useCommerce();
  const hydrated = useHydrated();
  return useMemo(() => {
    const staff =
      state.staff.find((s) => s.id === state.session.staffId && s.active) ?? null;
    const locationIds = staff
      ? allowedLocationIds(staff, state.locations.map((l) => l.id))
      : [];
    return {
      hydrated,
      staff,
      isSuperAdmin: staff?.role === "SUPER_ADMIN",
      can: (module: ModuleKey) => canAccess(staff, module),
      /** Locations this user may sell from or move stock in. */
      locationIds,
    };
  }, [state.staff, state.session.staffId, state.locations, hydrated]);
}
