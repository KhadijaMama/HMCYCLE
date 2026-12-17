"use client";

import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { useCommerce, useHydrated } from "@/commerce/store";
import { BlockRenderer, FaqList, tableOfContents } from "@/components/content/BlockRenderer";
import { formatContentDate } from "@/components/content/format";

/** A website page (legal, about, FAQ...) read live from the store. */
export function CmsPageView({ slug }: { slug: string }) {
  const state = useCommerce();
  const ready = useHydrated();
  const isStaff = Boolean(state.session.staffId);
  const page = state.content.pages.find((p) => p.slug === slug && (p.status === "PUBLISHED" || isStaff));

  if (!ready) {
    return (
      <div className="mx-auto max-w-3xl animate-pulse px-5 pb-20 pt-10 lg:px-8">
        <div className="h-3 w-24 rounded bg-white/10" />
        <div className="mt-4 h-9 w-2/3 rounded bg-white/10" />
        <div className="mt-8 space-y-3">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="h-4 rounded bg-white/5" />
          ))}
        </div>
      </div>
    );
  }

  if (!page) {
    return (
      <div className="mx-auto max-w-xl px-5 pb-24 pt-16 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">404</p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Page not found</h1>
        <p className="mt-3 text-sm text-white/55">The page you are looking for has moved or no longer exists.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full bg-accent px-6 py-3 text-xs font-bold uppercase tracking-wider text-black">
            Go home
          </Link>
          <Link href="/products" className="rounded-full border border-white/20 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white">
            Shop bikes
          </Link>
        </div>
      </div>
    );
  }

  const toc = tableOfContents(page.blocks);
  const hasFaqBlock = page.blocks.some((b) => b.type === "faq");
  const seoFaqs = page.seo.faqs.filter((f) => f.q.trim() && f.a.trim());
  const settings = state.settings;
  const whatsapp = state.content.social.whatsapp;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-8 sm:pt-12 lg:px-8">
      {page.status === "DRAFT" && (
        <p className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          Draft preview: only signed-in staff can see this page.
        </p>
      )}
      <nav className="text-xs text-white/45" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-white">Home</Link>
        <span className="px-2">/</span>
        <span className="text-white/70">{page.title}</span>
      </nav>

      <header className="mt-5 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{page.title}</h1>
        {page.excerpt && <p className="mt-3 text-base leading-relaxed text-white/60">{page.excerpt}</p>}
        <p className="mt-4 text-xs text-white/40">Last updated {formatContentDate(page.updatedAt, "long")}</p>
      </header>

      <div className={toc.length >= 3 ? "mt-10 grid gap-10 lg:grid-cols-[220px_1fr]" : "mt-10"}>
        {toc.length >= 3 && (
          <aside className="hidden lg:block">
            <div className="sticky top-32">
              <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/40">On this page</p>
              <ul className="mt-3 space-y-2 border-l border-white/10">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`} className="-ml-px block border-l border-transparent pl-4 text-sm text-white/55 hover:border-accent hover:text-white">
                      {item.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}

        <article className="min-w-0 max-w-3xl">
          <BlockRenderer blocks={page.blocks} />

          {!hasFaqBlock && seoFaqs.length > 0 && (
            <section className="mt-12">
              <h2 className="text-2xl font-semibold tracking-tight text-white">Frequently asked questions</h2>
              <div className="mt-5">
                <FaqList items={seoFaqs} />
              </div>
            </section>
          )}

          <section className="mt-14 rounded-3xl border border-white/10 bg-surface p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-white">Still have a question?</h2>
            <p className="mt-1 text-sm text-white/55">Our team in Surat is happy to help, 10am to 8:30pm every day.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              {settings.supportPhone && (
                <a
                  href={`tel:${settings.supportPhone.replace(/\s/g, "")}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-xs font-bold uppercase tracking-wider text-black"
                >
                  <Phone className="h-4 w-4" /> Call us
                </a>
              )}
              {whatsapp && (
                <a
                  href={`https://wa.me/${whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-5 text-xs font-bold uppercase tracking-wider text-white hover:border-accent hover:text-accent"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              )}
              <Link
                href="/contact"
                className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-5 text-xs font-bold uppercase tracking-wider text-white hover:border-accent hover:text-accent"
              >
                Contact page
              </Link>
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
