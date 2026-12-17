"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Clock, Link2, MessageCircle, Share2 } from "lucide-react";
import { readingMinutes } from "@/commerce/content";
import { useCommerce, useHydrated } from "@/commerce/store";
import { BlockRenderer, FaqList } from "@/components/content/BlockRenderer";
import { BlogCard, publishedPosts } from "@/components/content/BlogList";
import { formatContentDate } from "@/components/content/format";
import { ProductImage } from "@/components/shop/ProductImage";

function ShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => window.location.href;

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url: url() });
        return;
      } catch {
        /* closed by the user */
      }
    }
    copy();
  };
  const copy = () => {
    navigator.clipboard?.writeText(url()).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  const btn = "inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-xs font-semibold text-white/80 hover:border-accent hover:text-accent";

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={share} className={btn}>
        <Share2 className="h-4 w-4" /> Share
      </button>
      <button type="button" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${title} ${url()}`)}`, "_blank", "noopener")} className={btn}>
        <MessageCircle className="h-4 w-4" /> WhatsApp
      </button>
      <button type="button" onClick={copy} className={btn}>
        {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />} {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}

/** A blog post read live from the store. */
export function BlogPostView({ slug }: { slug: string }) {
  const state = useCommerce();
  const ready = useHydrated();
  const isStaff = Boolean(state.session.staffId);
  const post = state.content.blogPosts.find((p) => p.slug === slug && (p.status === "PUBLISHED" || isStaff));

  if (!ready) {
    return (
      <div className="mx-auto max-w-3xl animate-pulse px-5 pb-20 pt-10 lg:px-8">
        <div className="h-4 w-32 rounded bg-white/10" />
        <div className="mt-4 h-10 w-full rounded bg-white/10" />
        <div className="mt-8 aspect-[16/9] rounded-2xl bg-white/5" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-xl px-5 pb-24 pt-16 text-center">
        <h1 className="text-3xl font-semibold text-white">Post not found</h1>
        <p className="mt-3 text-sm text-white/55">This post has moved or is no longer available.</p>
        <Link href="/blog" className="mt-8 inline-block rounded-full bg-accent px-6 py-3 text-xs font-bold uppercase tracking-wider text-black">
          Back to the blog
        </Link>
      </div>
    );
  }

  const others = publishedPosts(state.content.blogPosts).filter((p) => p.id !== post.id);
  const related = [...others.filter((p) => p.category === post.category), ...others.filter((p) => p.category !== post.category)].slice(0, 3);
  const hasFaqBlock = post.blocks.some((b) => b.type === "faq");
  const seoFaqs = post.seo.faqs.filter((f) => f.q.trim() && f.a.trim());

  return (
    <div className="pb-20">
      <article className="mx-auto max-w-3xl px-5 pt-8 sm:pt-12 lg:px-8">
        {post.status === "DRAFT" && (
          <p className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
            Draft preview: only signed-in staff can see this post.
          </p>
        )}
        <nav className="text-xs text-white/45" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-white">Home</Link>
          <span className="px-2">/</span>
          <Link href="/blog" className="hover:text-white">Blog</Link>
          {post.category && (
            <>
              <span className="px-2">/</span>
              <Link href={`/blog?category=${encodeURIComponent(post.category)}`} className="hover:text-white">{post.category}</Link>
            </>
          )}
        </nav>

        <header className="mt-6">
          {post.category && <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">{post.category}</p>}
          <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-[42px]">{post.title}</h1>
          {post.excerpt && <p className="mt-4 text-lg leading-relaxed text-white/60">{post.excerpt}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/45">
            <span className="font-medium text-white/80">{post.author}</span>
            <span>·</span>
            <time dateTime={post.publishedAt}>{formatContentDate(post.publishedAt, "long")}</time>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> {readingMinutes(post.blocks)} min read
            </span>
          </div>
        </header>

        {post.cover && (
          <div className="mt-8 aspect-[16/9] overflow-hidden rounded-3xl border border-white/10 bg-surface">
            <ProductImage src={post.cover} alt={post.title} priority />
          </div>
        )}

        <BlockRenderer blocks={post.blocks} className="mt-10" />

        {!hasFaqBlock && seoFaqs.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-semibold tracking-tight text-white">Frequently asked questions</h2>
            <div className="mt-5">
              <FaqList items={seoFaqs} />
            </div>
          </section>
        )}

        <div className="mt-12 flex flex-col gap-5 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          {post.tags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <Link key={tag} href={`/blog?q=${encodeURIComponent(tag)}`} className="rounded-full bg-white/5 px-3 py-1.5 text-xs text-white/60 hover:text-white">
                  #{tag}
                </Link>
              ))}
            </div>
          ) : (
            <span />
          )}
          <ShareButtons title={post.title} />
        </div>

        <div className="mt-12 rounded-3xl bg-accent p-6 text-black sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.25em]">HM Cycle, Surat</p>
          <h2 className="mt-2 text-2xl font-semibold">Ready for your next ride?</h2>
          <p className="mt-2 text-sm text-black/70">Shop online with free delivery in Surat, or test ride at our Adajan and Vesu stores.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/products" className="inline-flex min-h-11 items-center rounded-full bg-black px-6 text-xs font-bold uppercase tracking-wider text-white">
              Shop bikes
            </Link>
            <Link href="/test-ride" className="inline-flex min-h-11 items-center rounded-full border border-black/30 px-6 text-xs font-bold uppercase tracking-wider">
              Book a test ride
            </Link>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="mx-auto mt-16 max-w-7xl px-5 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-white">Keep reading</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <BlogCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
