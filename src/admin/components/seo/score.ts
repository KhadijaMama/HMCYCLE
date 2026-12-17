import type { SeoMeta } from "@/commerce/types";
import type { Tone } from "@/commerce/labels";

export type SeoLevel = "good" | "warn" | "missing";

export type SeoCheck = { level: SeoLevel; issues: string[] };

/** Quick SEO check for one page: title and description length, keywords and share image. */
export function seoScore(seo: Partial<SeoMeta> | undefined, opts: { hasImage?: boolean } = {}): SeoCheck {
  const title = seo?.title?.trim() ?? "";
  const description = seo?.description?.trim() ?? "";
  const issues: string[] = [];
  if (!title) issues.push("No SEO title");
  else if (title.length < 30) issues.push("Title is short (under 30 characters)");
  else if (title.length > 60) issues.push("Title is long (over 60 characters)");
  if (!description) issues.push("No meta description");
  else if (description.length < 70) issues.push("Description is short (under 70 characters)");
  else if (description.length > 160) issues.push("Description is long (over 160 characters)");
  if (!seo?.keywords?.trim()) issues.push("No keywords");
  if (!seo?.ogImage?.trim() && !opts.hasImage) issues.push("No share image");
  const level: SeoLevel = !title && !description ? "missing" : issues.length === 0 ? "good" : "warn";
  return { level, issues };
}

export const LEVEL_BADGE: Record<SeoLevel, { label: string; tone: Tone }> = {
  good: { label: "Good", tone: "green" },
  warn: { label: "Needs work", tone: "amber" },
  missing: { label: "Missing", tone: "red" },
};
