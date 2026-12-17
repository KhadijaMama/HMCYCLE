"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useCommerce, useHydrated } from "@/commerce/store";
import type { FaqItem } from "@/commerce/types";
import { cn } from "@/lib/utils";

type Source =
  | { kind: "route"; path: string }
  | { kind: "category"; slug: string }
  | { kind: "brand"; slug: string }
  | { kind: "product"; slug: string };

/**
 * Questions and answers shown on the page (AEO). Reads the live store, so
 * FAQs edited in Admin → SEO & AEO show at once. Search engines also get
 * them as FAQPage schema from the server page.
 */
export function FaqSection({ source, title = "Frequently asked questions" }: { source: Source; title?: string }) {
  const state = useCommerce();
  const ready = useHydrated();
  const [open, setOpen] = useState<number | null>(0);

  let faqs: FaqItem[] = [];
  if (source.kind === "route") faqs = state.content.seo.routes[source.path]?.faqs ?? [];
  if (source.kind === "category") faqs = state.categories.find((c) => c.slug === source.slug)?.seo?.faqs ?? [];
  if (source.kind === "brand") faqs = state.brands.find((b) => b.slug === source.slug)?.seo?.faqs ?? [];
  if (source.kind === "product") faqs = state.products.find((p) => p.slug === source.slug)?.seo?.faqs ?? [];
  faqs = faqs.filter((f) => f.q.trim() && f.a.trim());

  if (!ready || faqs.length === 0) return null;

  return (
    <section className="mx-auto max-w-4xl px-5 pb-16 pt-4 lg:px-8">
      <h2 className="text-2xl font-semibold tracking-tight text-white">{title}</h2>
      <div className="mt-5 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-surface">
        {faqs.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={i}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="flex min-h-12 w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-white hover:bg-white/5 sm:text-base"
              >
                <span>{f.q}</span>
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-accent transition", isOpen && "rotate-180")} />
              </button>
              {isOpen && <p className="px-5 pb-5 text-sm leading-relaxed text-white/65">{f.a}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
