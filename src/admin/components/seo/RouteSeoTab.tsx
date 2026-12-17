"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Pencil, Plus } from "lucide-react";
import { emptySeo } from "@/commerce/content";
import { saveSeoSettings } from "@/commerce/actions";
import type { SeoMeta, SeoSettings } from "@/commerce/types";
import { SeoFields } from "@/admin/components/SeoFields";
import { Button, Card, Field, Input, Modal, Table, Td, Th, useNotify } from "@/admin/ui";
import { seoScore } from "./score";
import { SeoScoreBadge } from "./SeoScoreBadge";

const ROUTE_NAMES: Record<string, string> = {
  "/": "Home page",
  "/products": "All products",
  "/brands": "Brands",
  "/accessories": "Accessories",
  "/shop-by-age": "Shop by age",
  "/blog": "Blog",
  "/contact": "Contact",
  "/test-ride": "Test ride",
  "/service": "Service & repair",
  "/track-order": "Track order",
};

export function RouteSeoTab({ seo }: { seo: SeoSettings }) {
  const notify = useNotify();
  const [editing, setEditing] = useState<{ path: string; value: SeoMeta } | null>(null);
  const [adding, setAdding] = useState(false);
  const [newPath, setNewPath] = useState("");

  const paths = Array.from(new Set([...Object.keys(ROUTE_NAMES), ...Object.keys(seo.routes)]));

  const save = () => {
    if (!editing) return;
    const next = { ...seo, routes: { ...seo.routes, [editing.path]: editing.value } };
    if (notify(saveSeoSettings(next), "Page SEO saved")) setEditing(null);
  };

  const addRoute = () => {
    const path = `/${newPath.trim().replace(/^\/+/, "").replace(/\/+$/, "")}`;
    if (path === "/" && newPath.trim() !== "/") return;
    setAdding(false);
    setNewPath("");
    setEditing({ path, value: seo.routes[path] ?? emptySeo() });
  };

  return (
    <>
      <Card
        title="SEO for fixed shop pages"
        actions={
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            <Plus className="h-3.5 w-3.5" /> Add page path
          </Button>
        }
        padded={false}
      >
        <Table>
          <thead>
            <tr>
              <Th>Page</Th>
              <Th>SEO title</Th>
              <Th>FAQs</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {paths.map((path) => {
              const value = seo.routes[path];
              return (
                <tr key={path}>
                  <Td>
                    <p className="font-medium text-zinc-900">{ROUTE_NAMES[path] ?? path}</p>
                    <p className="text-xs text-zinc-500">{path}</p>
                  </Td>
                  <Td className="max-w-xs">
                    <p className="truncate text-sm text-zinc-700">{value?.title || <span className="text-zinc-400">Not set</span>}</p>
                  </Td>
                  <Td>{value?.faqs.length ?? 0}</Td>
                  <Td>
                    <SeoScoreBadge check={seoScore(value, { hasImage: Boolean(seo.ogImage) })} />
                    {value?.noIndex && <span className="ml-2 text-xs text-zinc-500">noindex</span>}
                  </Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link href={path} target="_blank" className="rounded-md p-2 text-zinc-500 hover:bg-zinc-100" aria-label="Open page">
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                      <Button size="sm" variant="ghost" onClick={() => setEditing({ path, value: value ?? emptySeo() })}>
                        <Pencil className="h-4 w-4" /> Edit
                      </Button>
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `SEO: ${ROUTE_NAMES[editing.path] ?? editing.path}` : ""}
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
            path={editing.path}
            fallbackTitle={seo.defaultTitle}
            fallbackDescription={seo.defaultDescription}
          />
        )}
      </Modal>

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Add page path"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdding(false)}>Cancel</Button>
            <Button onClick={addRoute} disabled={!newPath.trim()}>Continue</Button>
          </>
        }
      >
        <Field label="Page path" hint="For example /find-your-ride. Pages and blog posts have their own SEO in their editors.">
          <Input value={newPath} onChange={(e) => setNewPath(e.target.value)} placeholder="/find-your-ride" />
        </Field>
      </Modal>
    </>
  );
}
