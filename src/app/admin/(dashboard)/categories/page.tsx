"use client";

import { useMemo, useState } from "react";
import { CornerDownRight, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCategory, saveCategory, type CategoryInput } from "@/commerce/actions";
import { useCommerce } from "@/commerce/store";
import type { Category } from "@/commerce/types";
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
  Select,
  Table,
  Td,
  Textarea,
  Th,
  numberInput,
  useNotify,
} from "@/admin/ui";

type Editing = { id?: string; input: CategoryInput } | null;

function toInput(c: Category): CategoryInput {
  return {
    name: c.name,
    slug: c.slug,
    description: c.description,
    image: c.image,
    parentId: c.parentId,
    active: c.active,
    sortOrder: c.sortOrder,
  };
}

export default function CategoriesPage() {
  const state = useCommerce();
  const notify = useNotify();
  const [editing, setEditing] = useState<Editing>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);

  const productCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of state.products) map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1);
    return map;
  }, [state.products]);

  /** Parents in sort order, each followed by its children. */
  const rows = useMemo(() => {
    const bySort = (a: Category, b: Category) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);
    const ids = new Set(state.categories.map((c) => c.id));
    const roots = state.categories.filter((c) => !c.parentId || !ids.has(c.parentId)).sort(bySort);
    const out: { category: Category; depth: number }[] = [];
    for (const root of roots) {
      out.push({ category: root, depth: 0 });
      state.categories
        .filter((c) => c.parentId === root.id)
        .sort(bySort)
        .forEach((child) => out.push({ category: child, depth: 1 }));
    }
    return out;
  }, [state.categories]);

  const openNew = (parentId: string | null = null) =>
    setEditing({
      input: {
        name: "",
        description: "",
        image: "",
        parentId,
        active: true,
        sortOrder: state.categories.length + 1,
      },
    });

  const toggleActive = (c: Category) =>
    notify(saveCategory({ ...toInput(c), active: !c.active }, c.id), c.active ? `${c.name} hidden` : `${c.name} active`);

  const parentOptions = state.categories.filter((c) => !c.parentId && c.id !== editing?.id);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (notify(saveCategory(editing.input, editing.id), editing.id ? "Category updated" : "Category added")) setEditing(null);
  };

  const setInput = <K extends keyof CategoryInput>(key: K, value: CategoryInput[K]) =>
    setEditing((e) => (e ? { ...e, input: { ...e.input, [key]: value } } : e));

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle={`${state.categories.length} categories · sub-categories appear under their parent`}
        actions={
          <Button onClick={() => openNew()}>
            <Plus className="h-4 w-4" /> Add category
          </Button>
        }
      />

      <Card padded={false}>
        {rows.length === 0 ? (
          <EmptyState title="No categories yet" action={<Button onClick={() => openNew()}>Add category</Button>} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Category</Th>
                <Th className="text-right">Products</Th>
                <Th className="text-right">Sort</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ category: c, depth }) => (
                <tr key={c.id} className="hover:bg-zinc-50">
                  <Td>
                    <div className="flex items-center gap-3" style={{ paddingLeft: depth * 28 }}>
                      {depth > 0 && <CornerDownRight className="h-4 w-4 shrink-0 text-zinc-300" />}
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                        {c.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.image} alt="" className="h-full w-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-zinc-900">{c.name}</p>
                        <p className="line-clamp-1 text-xs text-zinc-500">{c.description || `/${c.slug}`}</p>
                      </div>
                    </div>
                  </Td>
                  <Td className="text-right font-medium">{productCount.get(c.id) ?? 0}</Td>
                  <Td className="text-right text-zinc-500">{c.sortOrder}</Td>
                  <Td>
                    <button type="button" onClick={() => toggleActive(c)} title={c.active ? "Click to hide" : "Click to make active"}>
                      <Badge tone={c.active ? "green" : "gray"}>{c.active ? "Active" : "Hidden"}</Badge>
                    </button>
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      {depth === 0 && (
                        <Button variant="ghost" size="sm" onClick={() => openNew(c.id)} title="Add sub-category">
                          <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Sub</span>
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="px-2" onClick={() => setEditing({ id: c.id, input: toInput(c) })} title="Edit">
                        <Pencil className="h-4 w-4" />
                        <span className="sr-only">Edit</span>
                      </Button>
                      <Button variant="ghost" size="sm" className="px-2 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setToDelete(c)} title="Delete">
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete</span>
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
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit category" : "Add category"}
      >
        {editing && (
          <form onSubmit={submit} className="space-y-4">
            <Field label="Name" required>
              <Input value={editing.input.name} onChange={(e) => setInput("name", e.target.value)} required autoFocus />
            </Field>
            <Field label="Parent category" hint="Leave empty for a main category">
              <Select
                value={editing.input.parentId ?? ""}
                onChange={(e) => setInput("parentId", e.target.value || null)}
              >
                <option value="">None (main category)</option>
                {parentOptions.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Description">
              <Textarea value={editing.input.description} onChange={(e) => setInput("description", e.target.value)} />
            </Field>
            <Field label="Image URL">
              <Input value={editing.input.image} onChange={(e) => setInput("image", e.target.value)} placeholder="https://…" />
            </Field>
            {editing.input.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={editing.input.image} alt="" className="h-28 w-full rounded-lg object-cover" />
            )}
            <div className="grid grid-cols-2 items-end gap-4">
              <Field label="Sort order" hint="Lower shows first">
                <Input type="number" value={editing.input.sortOrder} onChange={(e) => setInput("sortOrder", numberInput(e.target.value))} />
              </Field>
              <div className="pb-6">
                <Checkbox label="Active on shop" checked={editing.input.active} onChange={(v) => setInput("active", v)} />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-zinc-100 pt-4">
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit">{editing.id ? "Save changes" : "Add category"}</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title="Delete category?"
        message={
          <>
            <strong>{toDelete?.name}</strong> will be removed. Categories that still have products or sub-categories cannot be deleted.
          </>
        }
        onConfirm={() => {
          if (toDelete) notify(deleteCategory(toDelete.id), "Category deleted");
          setToDelete(null);
        }}
      />
    </>
  );
}
