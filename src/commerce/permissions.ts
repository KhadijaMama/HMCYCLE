import type { ModuleKey, StaffUser } from "./types";

/** Modules only a super admin can ever open. */
export const SUPER_ADMIN_ONLY: ModuleKey[] = ["staff", "settings", "activity", "payments", "whatsapp"];

export function canAccess(staff: StaffUser | null | undefined, module: ModuleKey) {
  if (!staff || !staff.active) return false;
  if (staff.role === "SUPER_ADMIN") return true;
  if (SUPER_ADMIN_ONLY.includes(module)) return false;
  return staff.modules.includes(module);
}

/** Locations this user may sell from or move stock in. */
export function allowedLocationIds(staff: StaffUser, allIds: string[]) {
  if (staff.role === "SUPER_ADMIN" || staff.locationIds.length === 0) return allIds;
  return allIds.filter((id) => staff.locationIds.includes(id));
}
