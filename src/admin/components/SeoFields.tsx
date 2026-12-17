"use client";

import { Plus, Trash2 } from "lucide-react";
import type { FaqItem, SeoMeta } from "@/commerce/types";
import { ImagePicker } from "@/admin/components/ImagePicker";
import { Button, Checkbox, Field, Input, Textarea } from "@/admin/ui";
import { cn } from "@/lib/utils";

const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;

function Counter({ value, max }: { value: string; max: number }) {
  const n = value.length;
  return (
    <span className={cn("text-[11px]", n === 0 ? "text-zinc-500" : n > max ? "text-amber-600" : "text-emerald-700")}>
      {n}/{max}
    </span>
  );
}

/**
 * SEO and AEO fields for any page: title, description, keywords, share
 * image, canonical URL, no-index and FAQs (published as FAQPage schema).
 * `fallbackTitle` and `fallbackDescription` show what Google sees when a
 * field is left empty.
 */
export function SeoFields({
  value,
  onChange,
  path,
  fallbackTitle = "",
  fallbackDescription = "",
  showFaqs = true,
}: {
  value: SeoMeta;
  onChange: (next: SeoMeta) => void;
  /** Page address, e.g. "/blog/cycle-size-guide", for the preview. */
  path: string;
  fallbackTitle?: string;
  fallbackDescription?: string;
  showFaqs?: boolean;
}) {
  const set = <K extends keyof SeoMeta>(key: K, v: SeoMeta[K]) => onChange({ ...value, [key]: v });
  const setFaq = (i: number, patch: Partial<FaqItem>) =>
    set(
      "faqs",
      value.faqs.map((f, j) => (j === i ? { ...f, ...patch } : f)),
    );

  const previewTitle = value.title || fallbackTitle || "Page title";
  const previewDescription = value.description || fallbackDescription || "Add a description so search results show a helpful summary.";

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-zinc-200 bg-white p-4">
        <p className="text-[11px] uppercase tracking-wider text-zinc-500">Google preview</p>
        <p className="mt-2 truncate text-xs text-emerald-700">hmcycle.com{path}</p>
        <p className="mt-1 line-clamp-1 text-lg text-blue-700">{previewTitle}</p>
        <p className="mt-1 line-clamp-2 text-sm text-zinc-600">{previewDescription}</p>
      </div>

      <Field label="SEO title" hint={<Counter value={value.title} max={TITLE_MAX} />}>
        <Input value={value.title} onChange={(e) => set("title", e.target.value)} placeholder={fallbackTitle || "e.g. Kids Cycles in Surat | HM Cycle"} />
      </Field>
      <Field label="Meta description" hint={<Counter value={value.description} max={DESCRIPTION_MAX} />}>
        <Textarea
          rows={3}
          value={value.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder={fallbackDescription || "One or two sentences that make people want to click"}
        />
      </Field>
      <Field label="Keywords" hint="Separate with commas, e.g. kids cycle Surat, cycle for 8 year old">
        <Input value={value.keywords} onChange={(e) => set("keywords", e.target.value)} />
      </Field>
      <Field label="Share image (WhatsApp, Facebook, X)" hint="1200 × 630 px works best. Empty = page image or site default.">
        <ImagePicker value={value.ogImage} onChange={(url) => set("ogImage", url)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Canonical URL" hint="Leave empty unless this page copies another page">
          <Input value={value.canonical} onChange={(e) => set("canonical", e.target.value)} placeholder="https://…" />
        </Field>
        <div className="flex items-end pb-2">
          <Checkbox checked={value.noIndex} onChange={(v) => set("noIndex", v)} label="Hide from Google (noindex)" />
        </div>
      </div>

      {showFaqs && (
        <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-zinc-900">FAQs for Google and AI answers (AEO)</p>
              <p className="text-xs text-zinc-500">Shown on the page and published as FAQ schema. Write questions the way customers ask them.</p>
            </div>
            <Button type="button" size="sm" variant="secondary" onClick={() => set("faqs", [...value.faqs, { q: "", a: "" }])}>
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
          {value.faqs.length === 0 && <p className="text-xs text-zinc-500">No FAQs yet.</p>}
          {value.faqs.map((f, i) => (
            <div key={i} className="space-y-2 rounded-lg bg-zinc-50 p-3">
              <div className="flex gap-2">
                <Input value={f.q} onChange={(e) => setFaq(i, { q: e.target.value })} placeholder="Question, e.g. Do you deliver cycles in Surat?" />
                <Button type="button" size="sm" variant="ghost" aria-label="Remove question" onClick={() => set("faqs", value.faqs.filter((_, j) => j !== i))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <Textarea rows={2} value={f.a} onChange={(e) => setFaq(i, { a: e.target.value })} placeholder="Short, direct answer" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
