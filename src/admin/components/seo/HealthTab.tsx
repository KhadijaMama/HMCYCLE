"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, ExternalLink, Info, XCircle } from "lucide-react";
import type { CommerceState, SeoMeta } from "@/commerce/types";
import { Card, StatCard } from "@/admin/ui";
import { cn } from "@/lib/utils";
import { entityRows } from "./EntitySeoTab";
import { seoScore } from "./score";

type Item = { name: string; href: string };
type Check = { label: string; help: string; level: "ok" | "warn" | "bad" | "info"; items: Item[]; okText?: string };

type Entry = { name: string; href: string; title: string; seo: SeoMeta | undefined; hasImage: boolean };

function allEntries(state: CommerceState): Entry[] {
  const entities = (["product", "category", "brand"] as const).flatMap((kind) =>
    entityRows(state, kind).map((r) => ({
      name: r.name,
      href: kind === "product" ? r.editHref ?? "/admin/seo" : `/admin/seo?tab=${kind === "category" ? "categories" : "brands"}`,
      title: r.seo?.title?.trim() || r.name,
      seo: r.seo,
      hasImage: Boolean(r.image),
    })),
  );
  const pages = state.content.pages.map((p) => ({ name: p.title, href: `/admin/pages/${p.id}`, title: p.seo.title.trim() || p.title, seo: p.seo, hasImage: false }));
  const posts = state.content.blogPosts.map((p) => ({ name: p.title, href: `/admin/blog/${p.id}`, title: p.seo.title.trim() || p.title, seo: p.seo, hasImage: Boolean(p.cover) }));
  const routes = Object.entries(state.content.seo.routes).map(([path, seo]) => ({ name: path, href: "/admin/seo?tab=pages", title: seo.title.trim() || path, seo, hasImage: true }));
  return [...entities, ...pages, ...posts, ...routes];
}

export function HealthTab({ state }: { state: CommerceState }) {
  const entries = allEntries(state);
  const site = state.content.seo;

  const longTitles = entries.filter((e) => (e.seo?.title?.trim().length ?? 0) > 60);
  const noDescription = entries.filter((e) => !e.seo?.description?.trim());
  const badDescription = entries.filter((e) => {
    const n = e.seo?.description?.trim().length ?? 0;
    return n > 0 && (n < 70 || n > 160);
  });

  const titleCount = new Map<string, Entry[]>();
  for (const e of entries) {
    const key = e.title.toLowerCase();
    titleCount.set(key, [...(titleCount.get(key) ?? []), e]);
  }
  const duplicates = [...titleCount.values()].filter((list) => list.length > 1).flat();

  const noImages = state.products.filter((p) => p.status === "ACTIVE" && p.images.length === 0);
  const drafts = [
    ...state.products.filter((p) => p.status === "DRAFT").map((p) => ({ name: `Product: ${p.name}`, href: `/admin/products/${p.id}` })),
    ...state.content.pages.filter((p) => p.status === "DRAFT").map((p) => ({ name: `Page: ${p.title}`, href: `/admin/pages/${p.id}` })),
    ...state.content.blogPosts.filter((p) => p.status === "DRAFT").map((p) => ({ name: `Post: ${p.title}`, href: `/admin/blog/${p.id}` })),
  ];
  const noIndex = entries.filter((e) => e.seo?.noIndex);

  const routesWithFaqs = Object.values(site.routes).filter((r) => r.faqs.length > 0).length;
  const categoriesWithFaqs = state.categories.filter((c) => (c.seo?.faqs.length ?? 0) > 0).length;
  const postsWithFaqs = state.content.blogPosts.filter((p) => p.seo.faqs.length > 0 || p.blocks.some((b) => b.type === "faq")).length;
  const noFaqCategories = state.categories.filter((c) => c.active && !(c.seo?.faqs.length ?? 0));

  const scores = entries.map((e) => seoScore(e.seo, { hasImage: e.hasImage }).level);
  const good = scores.filter((s) => s === "good").length;
  const percent = entries.length ? Math.round((good / entries.length) * 100) : 0;

  const siteIssues: Item[] = [];
  if (!site.siteUrl || site.siteUrl.includes("localhost")) siteIssues.push({ name: "Set your live website address", href: "/admin/seo?tab=site" });
  if (!site.googleVerification) siteIssues.push({ name: "Add Google Search Console verification", href: "/admin/seo?tab=site" });
  if (!site.ogImage) siteIssues.push({ name: "Add a default share image", href: "/admin/seo?tab=site" });
  if (site.defaultDescription.length < 70 || site.defaultDescription.length > 160) siteIssues.push({ name: "Default description should be 70–160 characters", href: "/admin/seo?tab=site" });

  const toItems = (list: Entry[]) => list.map((e) => ({ name: e.name, href: e.href }));

  const checks: Check[] = [
    { label: "Site settings", help: "Website address, Search Console and default share image.", level: siteIssues.length ? "warn" : "ok", items: siteIssues, okText: "All set" },
    { label: "Missing meta descriptions", help: "Google writes its own snippet when a description is missing, often a poor one.", level: noDescription.length ? "warn" : "ok", items: toItems(noDescription) },
    { label: "Descriptions too short or long", help: "Aim for 70–160 characters.", level: badDescription.length ? "warn" : "ok", items: toItems(badDescription) },
    { label: "Titles over 60 characters", help: "Long titles are cut off in search results.", level: longTitles.length ? "warn" : "ok", items: toItems(longTitles) },
    { label: "Duplicate titles", help: "Every page should have its own title so Google can tell them apart.", level: duplicates.length ? "bad" : "ok", items: toItems(duplicates) },
    { label: "Active products without images", help: "Products need at least one image for Google Shopping and image search.", level: noImages.length ? "bad" : "ok", items: noImages.map((p) => ({ name: p.name, href: `/admin/products/${p.id}` })) },
    { label: "Drafts (not visible to Google)", help: "Publish them when they are ready.", level: drafts.length ? "info" : "ok", items: drafts },
    { label: "Hidden from Google (noindex)", help: "Check these are hidden on purpose.", level: noIndex.length ? "info" : "ok", items: toItems(noIndex) },
    {
      label: "Categories without FAQs (AEO)",
      help: "Answer engines such as Google AI Overviews and ChatGPT pick up clear questions and answers from FAQ schema.",
      level: noFaqCategories.length ? "info" : "ok",
      items: noFaqCategories.map((c) => ({ name: c.name, href: "/admin/seo?tab=categories" })),
    },
  ];

  const icon = { ok: CheckCircle2, warn: AlertTriangle, bad: XCircle, info: Info };
  const color = { ok: "text-emerald-600", warn: "text-amber-600", bad: "text-red-600", info: "text-blue-600" };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="SEO score" value={`${percent}%`} hint={`${good} of ${entries.length} pages fully optimised`} />
        <StatCard label="Page FAQs" value={`${routesWithFaqs}/${Object.keys(site.routes).length}`} hint="Shop pages with FAQs" />
        <StatCard label="Category FAQs" value={`${categoriesWithFaqs}/${state.categories.length}`} hint="Categories with FAQs" />
        <StatCard label="Blog FAQs" value={`${postsWithFaqs}/${state.content.blogPosts.length}`} hint="Posts with FAQs" />
      </div>

      <Card title="Checklist" padded={false}>
        <ul className="divide-y divide-zinc-100">
          {checks.map((c) => {
            const Icon = icon[c.level];
            return (
              <li key={c.label} className="px-5 py-4">
                <details>
                  <summary className="flex cursor-pointer list-none items-start gap-3">
                    <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", color[c.level])} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-zinc-900">
                        {c.label}
                        <span className="ml-2 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">{c.level === "ok" ? c.okText ?? "None" : c.items.length}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">{c.help}</p>
                    </div>
                  </summary>
                  {c.items.length > 0 && (
                    <ul className="ml-8 mt-3 grid gap-1 sm:grid-cols-2">
                      {c.items.slice(0, 40).map((item, i) => (
                        <li key={`${item.name}-${i}`}>
                          <Link href={item.href} className="text-sm text-zinc-700 hover:text-zinc-900 hover:underline">
                            {item.name}
                          </Link>
                        </li>
                      ))}
                      {c.items.length > 40 && <li className="text-xs text-zinc-500">and {c.items.length - 40} more</li>}
                    </ul>
                  )}
                </details>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Sitemap and Google Search Console">
        <div className="flex flex-wrap gap-3">
          <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50">
            <ExternalLink className="h-4 w-4" /> View sitemap.xml
          </a>
          <a href="/robots.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50">
            <ExternalLink className="h-4 w-4" /> View robots.txt
          </a>
        </div>
        <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-zinc-600">
          <li>Open Google Search Console and add your domain as a property.</li>
          <li>Verify it with the HTML tag: paste its content value in Site defaults.</li>
          <li>Go to Sitemaps and submit <code className="rounded bg-zinc-100 px-1">sitemap.xml</code>.</li>
          <li>Create a Google Business Profile for each Surat store so you show up in “cycle shop near me” searches.</li>
        </ol>
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
          Sample mode: search engines currently read the default content. Your SEO edits here are saved in this browser and
          reach Google once the backend is connected.
        </p>
      </Card>
    </div>
  );
}
