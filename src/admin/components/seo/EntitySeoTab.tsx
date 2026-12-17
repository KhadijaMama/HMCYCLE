"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Pencil } from "lucide-react";
import { emptySeo } from "@/commerce/content";
import { saveEntitySeo } from "@/commerce/actions";
import type { CommerceState, SeoMeta } from "@/commerce/types";
import { SeoFields } from "@/admin/components/SeoFields";
import { Button, Card, EmptyState, Modal, SearchInput, Table, Td, Th, useNotify } from "@/admin/ui";
import { CATEGORY_IMAGES, brandImage } from "@/lib/images";
import { seoScore, type SeoLevel } from "./score";
import { SeoScoreBadge } from "./SeoScoreBadge";

export type EntityKind = "product" | "category" | "brand";

type Row = {
  id: string;
  name: string;
  description: string;
  path: string;
  image: string;
  seo: SeoMeta | undefined;
  extra: string;
  editHref: string | null;
};

export function entityRows(state: CommerceState, kind: EntityKind): Row[] {
  if (kind === "product")
    return state.products
      .filter((p) => p.status !== "ARCHIVED")
      .map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        path: `/products/${p.slug}`,
        image: p.images[0] ?? "",
        seo: p.seo,
        extra: p.status === "DRAFT" ? "Draft" : state.categories.find((c) => c.id === p.categoryId)?.name ?? "",
        editHref: `/admin/products/${p.id}`,
      }));
  if (kind === "category")
    return state.categories.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      path: `/categories/${c.slug}`,
      image: c.image || CATEGORY_IMAGES[c.slug] || "",
      seo: c.seo,
      extra: c.parentId ? `Under ${state.categories.find((x) => x.id === c.parentId)?.name ?? ""}` : "Top level",
      editHref: "/admin/categories",
    }));
  return state.brands.map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description,
    path: `/brands/${b.slug}`,
    image: brandImage(b.slug),
    seo: b.seo,
    extra: `${state.products.filter((p) => p.brandId === b.id).length} products`,
    editHref: "/admin/brands",
  }));
}

const KIND_LABEL: Record<EntityKind, string> = { product: "Products", category: "Categories", brand: "Brands" };

export function EntitySeoTab({ state, kind }: { state: CommerceState; kind: EntityKind }) {
  const notify = useNotify();
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<SeoLevel | "all">("all");
  const [editing, setEditing] = useState<{ row: Row; value: SeoMeta } | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entityRows(state, kind)
      .map((row) => ({ row, check: seoScore(row.seo, { hasImage: Boolean(row.image) }) }))
      .filter(({ row, check }) => (!q || row.name.toLowerCase().includes(q)) && (level === "all" || check.level === level));
  }, [state, kind, query, level]);

  const save = () => {
    if (!editing) return;
    if (notify(saveEntitySeo(kind, editing.row.id, editing.value), "SEO saved")) setEditing(null);
  };

  return (
    <>
      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-zinc-100 p-4 sm:flex-row sm:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder={`Search ${KIND_LABEL[kind].toLowerCase()}`} className="sm:max-w-xs sm:flex-1" />
          <div className="flex flex-wrap gap-1">
            {(["all", "missing", "warn", "good"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLevel(l)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${level === l ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"}`}
              >
                {l === "all" ? "All" : l === "missing" ? "Missing" : l === "warn" ? "Needs work" : "Good"}
              </button>
            ))}
          </div>
        </div>
        {rows.length === 0 ? (
          <div className="p-6">
            <EmptyState title="Nothing matches" text="Try another search or filter." />
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>SEO title</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ row, check }) => (
                <tr key={row.id}>
                  <Td>
                    <p className="font-medium text-zinc-900">{row.name}</p>
                    <p className="text-xs text-zinc-500">{row.extra}</p>
                  </Td>
                  <Td className="max-w-xs">
                    <p className="truncate text-sm text-zinc-700">{row.seo?.title || <span className="text-zinc-400">Uses name</span>}</p>
                  </Td>
                  <Td>
                    <SeoScoreBadge check={check} />
                    {check.issues.length > 0 && <p className="mt-1 text-xs text-zinc-500">{check.issues[0]}</p>}
                  </Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link href={row.path} target="_blank" className="rounded-md p-2 text-zinc-500 hover:bg-zinc-100" aria-label="View on site">
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                      {kind === "product" && row.editHref && (
                        <Link href={row.editHref} className="rounded-md px-2 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100">
                          Product
                        </Link>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => setEditing({ row, value: row.seo ?? emptySeo() })}>
                        <Pencil className="h-4 w-4" /> SEO
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `SEO: ${editing.row.name}` : ""}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={save}>Save</Button>
          </>
        }
      >
        {editing && (
          <SeoFields
            value={editing.value}
            onChange={(value) => setEditing({ ...editing, value })}
            path={editing.row.path}
            fallbackTitle={editing.row.name}
            fallbackDescription={editing.row.description}
          />
        )}
      </Modal>
    </>
  );
}
