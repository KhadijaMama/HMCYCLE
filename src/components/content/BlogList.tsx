"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Clock, Search } from "lucide-react";
import { readingMinutes } from "@/commerce/content";
import { useCommerce, useHydrated } from "@/commerce/store";
import type { BlogPost } from "@/commerce/types";
import { formatContentDate } from "@/components/content/format";
import { ProductImage } from "@/components/shop/ProductImage";
import { cn } from "@/lib/utils";

export function publishedPosts(posts: BlogPost[]) {
  return posts
    .filter((p) => p.status === "PUBLISHED")
    .sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt));
}

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface-elevated transition hover:border-white/25"
    >
      <div className="aspect-[16/10] overflow-hidden bg-surface">
        <ProductImage src={post.cover} alt={post.title} className="transition duration-500 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-white/40">
          {post.category && <span className="font-semibold uppercase tracking-wider text-accent">{post.category}</span>}
          <span>·</span>
          <time dateTime={post.publishedAt}>{formatContentDate(post.publishedAt)}</time>
        </div>
        <h2 className="mt-2 text-lg font-semibold leading-snug text-white group-hover:text-accent">{post.title}</h2>
        <p className="mt-2 line-clamp-3 flex-1 text-sm text-white/55">{post.excerpt}</p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-xs text-white/40">
          <Clock className="h-3.5 w-3.5" /> {readingMinutes(post.blocks)} min read
        </span>
      </div>
    </Link>
  );
}

export function BlogList() {
  const state = useCommerce();
  const ready = useHydrated();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const category = params.get("category") ?? "";
  const search = params.get("q") ?? "";

  const posts = useMemo(() => publishedPosts(state.content.blogPosts), [state.content.blogPosts]);
  const categories = useMemo(() => Array.from(new Set(posts.map((p) => p.category).filter(Boolean))).sort(), [posts]);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const q = search.trim().toLowerCase();
  const filtering = Boolean(category || q);
  const filtered = posts.filter(
    (p) =>
      (!category || p.category === category) &&
      (!q || p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q))),
  );
  const featured = filtering ? null : (posts.find((p) => p.featured) ?? posts[0] ?? null);
  const grid = featured ? filtered.filter((p) => p.id !== featured.id) : filtered;

  return (
    <div className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:pt-12 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">Journal</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Tips, guides and reviews</h1>
      <p className="mt-2 max-w-xl text-sm text-white/55">Buying guides, size charts, maintenance tips and riding routes from the HM Cycle team in Surat.</p>

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
          {["", ...categories].map((c) => (
            <button
              key={c || "all"}
              type="button"
              onClick={() => setParam("category", c)}
              className={cn(
                "min-h-10 shrink-0 rounded-full border px-4 text-xs font-semibold transition",
                category === c ? "border-accent bg-accent text-black" : "border-white/15 text-white/70 hover:border-white/40 hover:text-white",
              )}
            >
              {c || "All posts"}
            </button>
          ))}
        </div>
        <label className="flex items-center rounded-full border border-white/15 bg-white/5 focus-within:border-accent lg:w-72">
          <Search className="ml-4 h-4 w-4 shrink-0 text-white/40" />
          <input
            type="search"
            defaultValue={search}
            onChange={(e) => setParam("q", e.target.value)}
            placeholder="Search the blog"
            className="w-full bg-transparent px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/40"
            aria-label="Search the blog"
          />
        </label>
      </div>

      {!ready ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl bg-white/5" />
          ))}
        </div>
      ) : (
        <>
          {featured && (
            <Link
              href={`/blog/${featured.slug}`}
              className="group mt-8 grid overflow-hidden rounded-3xl border border-white/10 bg-surface-elevated transition hover:border-white/25 md:grid-cols-2"
            >
              <div className="aspect-[16/10] overflow-hidden bg-surface md:aspect-auto md:min-h-80">
                <ProductImage src={featured.cover} alt={featured.title} priority className="transition duration-500 group-hover:scale-105" />
              </div>
              <div className="flex flex-col justify-center p-6 sm:p-10">
                <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-accent">Featured · {featured.category}</p>
                <h2 className="mt-3 text-2xl font-semibold leading-tight text-white group-hover:text-accent sm:text-3xl">{featured.title}</h2>
                <p className="mt-3 line-clamp-3 text-sm text-white/60 sm:text-base">{featured.excerpt}</p>
                <p className="mt-5 flex items-center gap-2 text-xs text-white/40">
                  {formatContentDate(featured.publishedAt)} · <Clock className="h-3.5 w-3.5" /> {readingMinutes(featured.blocks)} min read
                </p>
              </div>
            </Link>
          )}

          {grid.length > 0 ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {grid.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            !featured && (
              <div className="mt-10 rounded-3xl border border-white/10 bg-surface p-10 text-center">
                <p className="text-white">No posts found.</p>
                {filtering && (
                  <button type="button" onClick={() => router.replace(pathname, { scroll: false })} className="mt-4 text-xs font-semibold uppercase tracking-wider text-accent">
                    Show all posts
                  </button>
                )}
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
