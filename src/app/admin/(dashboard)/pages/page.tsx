"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { useCommerce } from "@/commerce/store";
import type { CmsPage } from "@/commerce/types";
import {
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  PageHeader,
  SearchInput,
  Table,
  Tabs,
  Td,
  Th,
  formatDate,
} from "@/admin/ui";

const FOOTER_LABEL: Record<CmsPage["footerGroup"], string> = {
  legal: "Legal links",
  company: "Help column",
  none: "—",
};

type Filter = "ALL" | "PUBLISHED" | "DRAFT";

export default function PagesListPage() {
  const state = useCommerce();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const pages = state.content.pages;

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...pages]
      .filter((p) => filter === "ALL" || p.status === filter)
      .filter((p) => !q || p.title.toLowerCase().includes(q) || p.slug.includes(q))
      .sort((a, b) => a.footerGroup.localeCompare(b.footerGroup) || a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
  }, [pages, search, filter]);

  return (
    <div>
      <PageHeader
        title="Pages"
        subtitle="Legal pages, About us, FAQ and any other page on the website. Edit content and SEO for each page."
        actions={
          <ButtonLink href="/admin/pages/new">
            <Plus className="h-4 w-4" /> New page
          </ButtonLink>
        }
      />
      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-zinc-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={filter}
            onChange={setFilter}
            tabs={[
              { value: "ALL", label: "All", count: pages.length },
              { value: "PUBLISHED", label: "Published", count: pages.filter((p) => p.status === "PUBLISHED").length },
              { value: "DRAFT", label: "Drafts", count: pages.filter((p) => p.status === "DRAFT").length },
            ]}
          />
          <SearchInput value={search} onChange={setSearch} placeholder="Search pages" className="sm:w-72" />
        </div>
        {list.length === 0 ? (
          <EmptyState
            title={pages.length ? "No pages match" : "No pages yet"}
            text={pages.length ? "Try another search or filter." : "Create your first page, for example a privacy policy."}
            action={<ButtonLink href="/admin/pages/new">New page</ButtonLink>}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Title</Th>
                <Th>Address</Th>
                <Th>Footer</Th>
                <Th>Status</Th>
                <Th>SEO</Th>
                <Th>Updated</Th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className="hover:bg-zinc-50">
                  <Td>
                    <Link href={`/admin/pages/${p.id}`} className="font-medium text-zinc-900 hover:underline">
                      {p.title}
                    </Link>
                  </Td>
                  <Td>
                    {p.status === "PUBLISHED" ? (
                      <a href={`/${p.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-zinc-600 hover:text-zinc-900">
                        /{p.slug} <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-zinc-500">/{p.slug}</span>
                    )}
                  </Td>
                  <Td>{FOOTER_LABEL[p.footerGroup]}</Td>
                  <Td>
                    <Badge tone={p.status === "PUBLISHED" ? "green" : "amber"}>{p.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                  </Td>
                  <Td>
                    {p.seo.title && p.seo.description ? (
                      <Badge tone="green">Complete</Badge>
                    ) : (
                      <Badge tone="gray">Uses defaults</Badge>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap">{formatDate(p.updatedAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
