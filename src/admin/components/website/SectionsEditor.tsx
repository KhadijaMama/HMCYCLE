"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, ExternalLink, Eye, EyeOff, GripVertical, Plus, Trash2 } from "lucide-react";
import { saveHomeSections } from "@/commerce/actions";
import { HOME_SECTION_TYPES, blankSection, contentId } from "@/commerce/content";
import type { HomeSection, HomeSectionType } from "@/commerce/types";
import { Badge, Button, Card, ConfirmModal, EmptyState, Modal, useNotify } from "@/admin/ui";
import { cn } from "@/lib/utils";
import { move } from "./fields";
import { SectionForm } from "./SectionForm";

/** Copy of a section with fresh ids (also for slides, banners and items). */
function duplicate(section: HomeSection): HomeSection {
  const copy = structuredClone(section);
  return {
    ...copy,
    id: contentId("sec"),
    title: `${copy.title} (copy)`,
    slides: copy.slides.map((s) => ({ ...s, id: contentId("slide") })),
    banners: copy.banners.map((b) => ({ ...b, id: contentId("banner") })),
    items: copy.items.map((i) => ({ ...i, id: contentId("item") })),
  };
}

export function SectionsEditor({
  initial,
  selectedId: selectedFromParent,
  onSelect: setSelectedId,
}: {
  initial: HomeSection[];
  /** Kept by the page so the selection survives a save. */
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const notify = useNotify();
  const [draft, setDraft] = useState<HomeSection[]>(() => structuredClone(initial));
  const selectedId = draft.some((s) => s.id === selectedFromParent) ? selectedFromParent : (draft[0]?.id ?? null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<HomeSection | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const selected = draft.find((s) => s.id === selectedId) ?? null;
  const selectedIndex = draft.findIndex((s) => s.id === selectedId);

  const update = (id: string, patch: Partial<HomeSection>) => setDraft((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const insertAfterSelected = (section: HomeSection) => {
    setDraft((list) => {
      const at = selectedIndex >= 0 ? selectedIndex + 1 : list.length;
      const next = [...list];
      next.splice(at, 0, section);
      return next;
    });
    setSelectedId(section.id);
  };

  const addSection = (type: HomeSectionType) => {
    insertAfterSelected(blankSection(type));
    setAdding(false);
  };

  const confirmDelete = () => {
    if (!deleting) return;
    const index = draft.findIndex((s) => s.id === deleting.id);
    const next = draft.filter((s) => s.id !== deleting.id);
    setDraft(next);
    if (selectedId === deleting.id) setSelectedId(next[Math.min(index, next.length - 1)]?.id ?? null);
    setDeleting(null);
  };

  const save = () => notify(saveHomeSections(draft), "Home page saved. Changes are live on the site.");

  const drop = (to: number) => {
    if (dragIndex !== null) setDraft((list) => move(list, dragIndex, to));
    setDragIndex(null);
    setOverIndex(null);
  };

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 -mx-1 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-600">
          <span>
            {draft.filter((s) => s.enabled).length} of {draft.length} sections visible
          </span>
          {dirty ? <Badge tone="amber">Unsaved changes</Badge> : <Badge tone="green">All changes saved</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
          >
            <ExternalLink className="h-4 w-4" /> View home page
          </a>
          <Button variant="secondary" disabled={!dirty} onClick={() => setDraft(structuredClone(initial))}>
            Discard
          </Button>
          <Button disabled={!dirty} onClick={save}>
            Save changes
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Card
          title="Sections (top to bottom)"
          actions={
            <Button size="sm" variant="accent" onClick={() => setAdding(true)}>
              <Plus className="h-3.5 w-3.5" /> Add section
            </Button>
          }
          padded={false}
        >
          {draft.length === 0 ? (
            <EmptyState title="No sections yet" text="Add a section to start building the home page." />
          ) : (
            <ul className="divide-y divide-zinc-100">
              {draft.map((s, i) => (
                <li
                  key={s.id}
                  draggable
                  onDragStart={(e) => {
                    setDragIndex(i);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (overIndex !== i) setOverIndex(i);
                  }}
                  onDragLeave={() => setOverIndex((o) => (o === i ? null : o))}
                  onDrop={(e) => {
                    e.preventDefault();
                    drop(i);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  className={cn(
                    "group flex items-center gap-2 px-3 py-2.5 transition",
                    s.id === selectedId ? "bg-lime-50" : "hover:bg-zinc-50",
                    overIndex === i && dragIndex !== null && dragIndex !== i && "ring-2 ring-inset ring-lime-400",
                    dragIndex === i && "opacity-40",
                  )}
                >
                  <GripVertical className="hidden h-4 w-4 shrink-0 cursor-grab text-zinc-400 sm:block" aria-hidden />
                  <button type="button" onClick={() => setSelectedId(s.id)} className="min-w-0 flex-1 text-left">
                    <p className={cn("truncate text-sm font-medium", s.enabled ? "text-zinc-900" : "text-zinc-400 line-through")}>
                      {s.title || HOME_SECTION_TYPES[s.type].label}
                    </p>
                    <p className="truncate text-[11px] text-zinc-500">{HOME_SECTION_TYPES[s.type].label}</p>
                  </button>
                  <div className="flex shrink-0 items-center">
                    <IconButton label={s.enabled ? "Hide" : "Show"} onClick={() => update(s.id, { enabled: !s.enabled })}>
                      {s.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-zinc-400" />}
                    </IconButton>
                    <IconButton label="Move up" disabled={i === 0} onClick={() => setDraft((l) => move(l, i, i - 1))}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton label="Move down" disabled={i === draft.length - 1} onClick={() => setDraft((l) => move(l, i, i + 1))}>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      label="Duplicate"
                      onClick={() => {
                        const copy = duplicate(s);
                        setDraft((l) => {
                          const next = [...l];
                          next.splice(i + 1, 0, copy);
                          return next;
                        });
                        setSelectedId(copy.id);
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton label="Delete" onClick={() => setDeleting(s)}>
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-zinc-100 px-4 py-2.5 text-[11px] text-zinc-500">Drag sections or use the arrows to change the order.</p>
        </Card>

        <Card title={selected ? `Edit: ${selected.title || HOME_SECTION_TYPES[selected.type].label}` : "Edit section"}>
          {selected ? (
            <SectionForm key={selected.id} section={selected} onChange={(patch) => update(selected.id, patch)} />
          ) : (
            <EmptyState title="Choose a section" text="Pick a section on the left to edit it." />
          )}
        </Card>
      </div>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add a section" size="lg">
        <p className="mb-3 text-sm text-zinc-500">
          {selected ? `It will be added below “${selected.title || HOME_SECTION_TYPES[selected.type].label}”.` : "It will be added at the end."}
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(HOME_SECTION_TYPES) as HomeSectionType[]).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => addSection(type)}
              className="rounded-xl border border-zinc-200 p-3 text-left transition hover:border-zinc-900 hover:bg-zinc-50"
            >
              <p className="text-sm font-semibold text-zinc-900">{HOME_SECTION_TYPES[type].label}</p>
              <p className="mt-0.5 text-xs text-zinc-500">{HOME_SECTION_TYPES[type].description}</p>
            </button>
          ))}
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete this section?"
        message={`“${deleting?.title || ""}” will be removed from the home page when you save. To keep it without showing it, hide it instead.`}
      />
    </div>
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}
