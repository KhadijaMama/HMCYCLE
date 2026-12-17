"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Star } from "lucide-react";
import { useCommerce } from "@/commerce/store";
import {
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  PageHeader,
  SearchInput,
  Select,
  Table,
  Tabs,
  Td,
  Th,
  formatDate,
} from "@/admin/ui";
import { ProductImage } from "@/components/shop/ProductImage";

type Filter = "ALL" | "PUBLISHED" | "DRAFT";

export default function BlogListPage() {
  const state = useCommerce();
  const posts = state.content.blogPosts;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [category, setCategory] = useState("");

  const categories = useMemo(() => Array.from(new Set(posts.map((p) => p.category).filter(Boolean))).sort(), [posts]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...posts]
      .filter((p) => filter === "ALL" || p.status === filter)
      .filter((p) => !category || p.category === category)
      .filter((p) => !q || p.title.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q)))
      .sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt));
  }, [posts, search, filter, category]);

  return (
    <div>
      <PageHeader
        title="Blog"
        subtitle="Buying guides, tips and news. Each post has its own SEO and FAQs."
        actions={
          <ButtonLink href="/admin/blog/new">
            <Plus className="h-4 w-4" /> New post
          </ButtonLink>
        }
      />
      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-zinc-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={filter}
            onChange={setFilter}
            tabs={[
              { value: "ALL", label: "All", count: posts.length },
              { value: "PUBLISHED", label: "Published", count: posts.filter((p) => p.status === "PUBLISHED").length },
              { value: "DRAFT", label: "Drafts", count: posts.filter((p) => p.status === "DRAFT").length },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="sm:w-48">
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
            <SearchInput value={search} onChange={setSearch} placeholder="Search title or tag" className="sm:w-64" />
          </div>
        </div>
        {list.length === 0 ? (
          <EmptyState
            title={posts.length ? "No posts match" : "No posts yet"}
            text={posts.length ? "Try another search or filter." : "Write your first post, for example a cycle size guide."}
            action={<ButtonLink href="/admin/blog/new">New post</ButtonLink>}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Post</Th>
                <Th>Category</Th>
                <Th>Status</Th>
                <Th>SEO</Th>
                <Th>Published</Th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className="hover:bg-zinc-50">
                  <Td>
                    <Link href={`/admin/blog/${p.id}`} className="flex items-center gap-3">
                      <span className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                        <ProductImage src={p.cover} alt="" />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 font-medium text-zinc-900 hover:underline">
                          {p.featured && <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />}
                          <span className="line-clamp-1">{p.title}</span>
                        </span>
                        <span className="block truncate text-xs text-zinc-500">/blog/{p.slug}</span>
                      </span>
                    </Link>
                  </Td>
                  <Td>{p.category || "—"}</Td>
                  <Td>
                    <Badge tone={p.status === "PUBLISHED" ? "green" : "amber"}>{p.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                  </Td>
                  <Td>
                    {p.seo.title && p.seo.description ? <Badge tone="green">Complete</Badge> : <Badge tone="gray">Uses defaults</Badge>}
                  </Td>
                  <Td className="whitespace-nowrap">{formatDate(p.publishedAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
