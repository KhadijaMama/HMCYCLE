"use client";

import Link from "next/link";
import type { CommerceState } from "@/commerce/types";
import { Badge, Card, EmptyState, Table, Td, Th } from "@/admin/ui";
import { seoScore } from "./score";
import { SeoScoreBadge } from "./SeoScoreBadge";

/** Read-only SEO status of pages and blog posts; editing happens in their own editors. */
export function ContentSeoTab({ state }: { state: CommerceState }) {
  const { pages, blogPosts } = state.content;
  return (
    <div className="space-y-5">
      <Card title={`Pages (${pages.length})`} padded={false}>
        {pages.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No pages yet" />
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Page</Th>
                <Th>Status</Th>
                <Th>FAQs</Th>
                <Th>SEO</Th>
                <Th className="text-right">Edit</Th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p.id}>
                  <Td>
                    <p className="font-medium text-zinc-900">{p.title}</p>
                    <p className="text-xs text-zinc-500">/{p.slug}</p>
                  </Td>
                  <Td>
                    <Badge tone={p.status === "PUBLISHED" ? "green" : "amber"}>{p.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                    {p.seo.noIndex && <span className="ml-2 text-xs text-zinc-500">noindex</span>}
                  </Td>
                  <Td>{p.seo.faqs.length}</Td>
                  <Td>
                    <SeoScoreBadge check={seoScore(p.seo, { hasImage: false })} />
                  </Td>
                  <Td className="text-right">
                    <Link href={`/admin/pages/${p.id}`} className="text-sm font-medium text-zinc-900 hover:underline">
                      Open editor
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Card title={`Blog posts (${blogPosts.length})`} padded={false}>
        {blogPosts.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No blog posts yet" />
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Post</Th>
                <Th>Status</Th>
                <Th>FAQs</Th>
                <Th>SEO</Th>
                <Th className="text-right">Edit</Th>
              </tr>
            </thead>
            <tbody>
              {blogPosts.map((p) => (
                <tr key={p.id}>
                  <Td>
                    <p className="font-medium text-zinc-900">{p.title}</p>
                    <p className="text-xs text-zinc-500">/blog/{p.slug}</p>
                  </Td>
                  <Td>
                    <Badge tone={p.status === "PUBLISHED" ? "green" : "amber"}>{p.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                  </Td>
                  <Td>{p.seo.faqs.length}</Td>
                  <Td>
                    <SeoScoreBadge check={seoScore(p.seo, { hasImage: Boolean(p.cover) })} />
                  </Td>
                  <Td className="text-right">
                    <Link href={`/admin/blog/${p.id}`} className="text-sm font-medium text-zinc-900 hover:underline">
                      Open editor
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
