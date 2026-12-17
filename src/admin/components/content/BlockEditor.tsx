"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { BLOCK_TYPES, blankBlock, contentId } from "@/commerce/content";
import type { ContentBlock, ContentBlockType } from "@/commerce/types";
import { ImagePicker } from "@/admin/components/ImagePicker";
import { Button, Checkbox, Field, Input, Select, Textarea } from "@/admin/ui";
import { BlockRenderer } from "@/components/content/BlockRenderer";
import { cn } from "@/lib/utils";

const TYPE_ORDER = Object.keys(BLOCK_TYPES) as ContentBlockType[];

function AddBlockMenu({ onAdd, label = "Add block" }: { onAdd: (type: ContentBlockType) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Button type="button" size="sm" variant="secondary" onClick={() => setOpen((v) => !v)}>
        <Plus className="h-3.5 w-3.5" /> {label}
      </Button>
      {open && (
        <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 z-10 cursor-default" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-20 mt-1 grid w-60 gap-0.5 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg">
            {TYPE_ORDER.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  onAdd(type);
                  setOpen(false);
                }}
                className="rounded-lg px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-100"
              >
                {BLOCK_TYPES[type]}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ListEditor({
  items,
  onChange,
  placeholder,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex gap-2">
          <Input
            value={item}
            placeholder={placeholder}
            onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
          />
          <Button type="button" size="sm" variant="ghost" aria-label="Remove item" onClick={() => onChange(items.filter((_, j) => j !== i))}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button type="button" size="sm" variant="ghost" onClick={() => onChange([...items, ""])}>
        <Plus className="h-3.5 w-3.5" /> Add item
      </Button>
    </div>
  );
}

const INLINE_HELP = "Formatting: **bold**, *italic*, [link text](/products). Leave an empty line between paragraphs.";

function BlockFields({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  switch (block.type) {
    case "heading":
      return (
        <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
          <Field label="Size">
            <Select value={block.level} onChange={(e) => onChange({ ...block, level: Number(e.target.value) === 3 ? 3 : 2 })}>
              <option value={2}>Large (H2)</option>
              <option value={3}>Small (H3)</option>
            </Select>
          </Field>
          <Field label="Text">
            <Input value={block.text} onChange={(e) => onChange({ ...block, text: e.target.value })} />
          </Field>
        </div>
      );
    case "paragraph":
      return (
        <Field label="Text" hint={INLINE_HELP}>
          <Textarea rows={5} value={block.text} onChange={(e) => onChange({ ...block, text: e.target.value })} />
        </Field>
      );
    case "list":
      return (
        <div className="space-y-3">
          <Checkbox checked={block.ordered} onChange={(v) => onChange({ ...block, ordered: v })} label="Numbered list" />
          <ListEditor items={block.items} onChange={(items) => onChange({ ...block, items })} placeholder="List item" />
          <p className="text-xs text-zinc-500">{INLINE_HELP}</p>
        </div>
      );
    case "image":
      return (
        <div className="space-y-3">
          <ImagePicker value={block.src} onChange={(src) => onChange({ ...block, src })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Alt text" hint="Describe the image for Google and screen readers">
              <Input value={block.alt} onChange={(e) => onChange({ ...block, alt: e.target.value })} />
            </Field>
            <Field label="Caption (optional)">
              <Input value={block.caption} onChange={(e) => onChange({ ...block, caption: e.target.value })} />
            </Field>
          </div>
        </div>
      );
    case "quote":
      return (
        <div className="grid gap-3">
          <Field label="Quote">
            <Textarea rows={3} value={block.text} onChange={(e) => onChange({ ...block, text: e.target.value })} />
          </Field>
          <Field label="Who said it (optional)">
            <Input value={block.cite} onChange={(e) => onChange({ ...block, cite: e.target.value })} />
          </Field>
        </div>
      );
    case "callout":
      return (
        <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
          <Field label="Style">
            <Select value={block.tone} onChange={(e) => onChange({ ...block, tone: e.target.value as typeof block.tone })}>
              <option value="info">Information (blue)</option>
              <option value="success">Tip (green)</option>
              <option value="warning">Warning (amber)</option>
            </Select>
          </Field>
          <Field label="Text" hint={INLINE_HELP}>
            <Textarea rows={3} value={block.text} onChange={(e) => onChange({ ...block, text: e.target.value })} />
          </Field>
        </div>
      );
    case "button":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Button text">
            <Input value={block.label} onChange={(e) => onChange({ ...block, label: e.target.value })} />
          </Field>
          <Field label="Link" hint="A shop page like /products or a full https:// link">
            <Input value={block.href} onChange={(e) => onChange({ ...block, href: e.target.value })} />
          </Field>
        </div>
      );
    case "faq":
      return (
        <div className="space-y-3">
          {block.items.map((item, i) => (
            <div key={i} className="space-y-2 rounded-lg bg-zinc-50 p-3">
              <div className="flex gap-2">
                <Input
                  value={item.q}
                  placeholder="Question"
                  onChange={(e) => onChange({ ...block, items: block.items.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label="Remove question"
                  onClick={() => onChange({ ...block, items: block.items.filter((_, j) => j !== i) })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <Textarea
                rows={2}
                value={item.a}
                placeholder="Answer"
                onChange={(e) => onChange({ ...block, items: block.items.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })}
              />
            </div>
          ))}
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange({ ...block, items: [...block.items, { q: "", a: "" }] })}>
            <Plus className="h-3.5 w-3.5" /> Add question
          </Button>
          <p className="text-xs text-zinc-500">These questions are also published as FAQ schema for Google and AI answers.</p>
        </div>
      );
    case "table": {
      const cols = Math.max(1, ...block.rows.map((r) => r.length));
      const rows = block.rows.map((r) => Array.from({ length: cols }, (_, i) => r[i] ?? ""));
      const setCell = (r: number, c: number, v: string) =>
        onChange({ ...block, rows: rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v : x)) : row)) });
      return (
        <div className="space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] border-separate border-spacing-1">
              <tbody>
                {rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => (
                      <td key={c}>
                        <Input
                          value={cell}
                          placeholder={r === 0 ? `Heading ${c + 1}` : ""}
                          className={cn(r === 0 && "font-semibold")}
                          onChange={(e) => setCell(r, c, e.target.value)}
                        />
                      </td>
                    ))}
                    <td className="w-8">
                      {r > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label="Remove row"
                          onClick={() => onChange({ ...block, rows: rows.filter((_, i) => i !== r) })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange({ ...block, rows: [...rows, Array(cols).fill("")] })}>
              <Plus className="h-3.5 w-3.5" /> Row
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange({ ...block, rows: rows.map((r) => [...r, ""]) })}>
              <Plus className="h-3.5 w-3.5" /> Column
            </Button>
            {cols > 1 && (
              <Button type="button" size="sm" variant="ghost" onClick={() => onChange({ ...block, rows: rows.map((r) => r.slice(0, -1)) })}>
                <Trash2 className="h-3.5 w-3.5" /> Last column
              </Button>
            )}
          </div>
          <p className="text-xs text-zinc-500">The first row is the table heading.</p>
        </div>
      );
    }
    case "divider":
      return <p className="text-xs text-zinc-500">A thin line between sections.</p>;
  }
}

/** Edit page or blog content as a list of blocks. */
export function BlockEditor({ value, onChange }: { value: ContentBlock[]; onChange: (blocks: ContentBlock[]) => void }) {
  const [preview, setPreview] = useState(false);

  const update = (i: number, block: ContentBlock) => onChange(value.map((b, j) => (j === i ? block : b)));
  const insertAt = (i: number, type: ContentBlockType) => {
    const next = [...value];
    next.splice(i, 0, blankBlock(type));
    onChange(next);
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const duplicate = (i: number) => {
    const next = [...value];
    next.splice(i + 1, 0, { ...structuredClone(value[i]), id: contentId("blk") });
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-zinc-500">{value.length} blocks</p>
        <div className="flex gap-1 rounded-lg bg-zinc-100 p-1">
          <button
            type="button"
            onClick={() => setPreview(false)}
            className={cn("flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium", !preview ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600")}
          >
            <Pencil className="h-3.5 w-3.5" /> Edit
          </button>
          <button
            type="button"
            onClick={() => setPreview(true)}
            className={cn("flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium", preview ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600")}
          >
            <Eye className="h-3.5 w-3.5" /> Preview
          </button>
        </div>
      </div>

      {preview ? (
        <div className="rounded-xl bg-[#050505] p-5 sm:p-8">
          {value.length ? <BlockRenderer blocks={value} /> : <p className="text-sm text-white/50">Nothing to preview yet.</p>}
        </div>
      ) : (
        <>
          {value.length === 0 && (
            <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center">
              <p className="text-sm text-zinc-500">No content yet. Add your first block.</p>
              <div className="mt-3 flex justify-center">
                <AddBlockMenu onAdd={(type) => insertAt(0, type)} />
              </div>
            </div>
          )}
          {value.map((block, i) => (
            <div key={block.id} className="rounded-xl border border-zinc-200 bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-100 px-3 py-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  {i + 1}. {BLOCK_TYPES[block.type]}
                </span>
                <div className="flex items-center gap-0.5">
                  <Button type="button" size="sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button type="button" size="sm" variant="ghost" aria-label="Move down" disabled={i === value.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button type="button" size="sm" variant="ghost" aria-label="Duplicate" onClick={() => duplicate(i)}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button type="button" size="sm" variant="ghost" aria-label="Delete block" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                  </Button>
                </div>
              </div>
              <div className="p-3">
                <BlockFields block={block} onChange={(b) => update(i, b)} />
              </div>
              <div className="border-t border-zinc-100 px-3 py-2">
                <AddBlockMenu label="Add block below" onAdd={(type) => insertAt(i + 1, type)} />
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
