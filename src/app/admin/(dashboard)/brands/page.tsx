"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteBrand, saveBrand, type BrandInput } from "@/commerce/actions";
import { useCommerce } from "@/commerce/store";
import type { Brand } from "@/commerce/types";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmModal,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Textarea,
  useNotify,
} from "@/admin/ui";

type Editing = { id?: string; input: BrandInput } | null;

export default function BrandsPage() {
  const state = useCommerce();
  const notify = useNotify();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Editing>(null);
  const [toDelete, setToDelete] = useState<Brand | null>(null);

  const productCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of state.products) map.set(p.brandId, (map.get(p.brandId) ?? 0) + 1);
    return map;
  }, [state.products]);

  const brands = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.brands
      .filter((b) => !q || b.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [state.brands, query]);

  const setInput = <K extends keyof BrandInput>(key: K, value: BrandInput[K]) =>
    setEditing((e) => (e ? { ...e, input: { ...e.input, [key]: value } } : e));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (notify(saveBrand(editing.input, editing.id), editing.id ? "Brand updated" : "Brand added")) setEditing(null);
  };

  const openNew = () => setEditing({ input: { name: "", logo: "", description: "", active: true } });

  return (
    <>
      <PageHeader
        title="Brands"
        subtitle={`${state.brands.length} brands`}
        actions={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> Add brand
          </Button>
        }
      />

      <SearchInput value={query} onChange={setQuery} placeholder="Search brands" className="mb-4 max-w-sm" />

      {brands.length === 0 ? (
        <Card>
          <EmptyState
            title={query ? "No brands match your search" : "No brands yet"}
            action={!query && <Button onClick={openNew}>Add brand</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {brands.map((b) => (
            <div key={b.id} className="flex flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-100 bg-zinc-50">
                  {b.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.logo} alt={b.name} className="h-full w-full object-contain p-1" />
                  ) : (
                    <span className="text-lg font-bold text-zinc-400">{b.name.slice(0, 2).toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold text-zinc-900">{b.name}</p>
                    <Badge tone={b.active ? "green" : "gray"}>{b.active ? "Active" : "Hidden"}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500">{productCount.get(b.id) ?? 0} products</p>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 flex-1 text-sm text-zinc-600">{b.description || "No description"}</p>
              <div className="mt-4 flex justify-end gap-1 border-t border-zinc-100 pt-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setEditing({ id: b.id, input: { name: b.name, logo: b.logo, description: b.description, active: b.active } })
                  }
                >
                  <Pencil className="h-4 w-4" /> Edit
                </Button>
                <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setToDelete(b)}>
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? "Edit brand" : "Add brand"}>
        {editing && (
          <form onSubmit={submit} className="space-y-4">
            <Field label="Brand name" required>
              <Input value={editing.input.name} onChange={(e) => setInput("name", e.target.value)} required autoFocus />
            </Field>
            <Field label="Logo URL">
              <Input value={editing.input.logo} onChange={(e) => setInput("logo", e.target.value)} placeholder="https://… or /brands/logo.svg" />
            </Field>
            <Field label="Description">
              <Textarea value={editing.input.description} onChange={(e) => setInput("description", e.target.value)} />
            </Field>
            <Checkbox label="Active on shop" checked={editing.input.active} onChange={(v) => setInput("active", v)} />
            <div className="flex justify-end gap-2 border-t border-zinc-100 pt-4">
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit">{editing.id ? "Save changes" : "Add brand"}</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title="Delete brand?"
        message={
          <>
            <strong>{toDelete?.name}</strong> will be removed. Brands that still have products cannot be deleted.
          </>
        }
        onConfirm={() => {
          if (toDelete) notify(deleteBrand(toDelete.id), "Brand deleted");
          setToDelete(null);
        }}
      />
    </>
  );
}
