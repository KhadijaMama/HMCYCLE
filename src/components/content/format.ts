/** Dates for content pages, e.g. "17 Dec 2026". */
export function formatContentDate(iso: string, month: "short" | "long" = "short") {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month, year: "numeric" }).format(d);
}
