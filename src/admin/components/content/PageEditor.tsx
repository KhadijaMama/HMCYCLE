"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Save, Trash2 } from "lucide-react";
import { deletePage, savePage } from "@/commerce/actions";
import { emptySeo, slugify } from "@/commerce/content";
import type { CmsPage } from "@/commerce/types";
import { BlockEditor } from "@/admin/components/content/BlockEditor";
import { SeoFields } from "@/admin/components/SeoFields";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  ConfirmModal,
  Field,
  Input,
  PageHeader,
  Select,
  Textarea,
  formatDate,
  numberInput,
  useNotify,
} from "@/admin/ui";

type Draft = Omit<CmsPage, "id" | "createdAt" | "updatedAt">;

function toDraft(page?: CmsPage): Draft {
  if (!page) {
    return {
      title: "",
      slug: "",
      excerpt: "",
      footerGroup: "none",
      blocks: [],
      status: "DRAFT",
      sortOrder: 10,
      seo: emptySeo(),
    };
  }
  const { id, createdAt, updatedAt, ...rest } = page;
  void id;
  void createdAt;
  void updatedAt;
  return structuredClone(rest);
}

/** Create or edit a website page. Key it by page id so the draft resets per page. */
export function PageEditor({ page }: { page?: CmsPage }) {
  const router = useRouter();
  const notify = useNotify();
  const [draft, setDraft] = useState<Draft>(() => toDraft(page));
  const [saved, setSaved] = useState(() => JSON.stringify(toDraft(page)));
  const [slugTouched, setSlugTouched] = useState(Boolean(page));
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const dirty = JSON.stringify(draft) !== saved;
  const slug = draft.slug || slugify(draft.title);

  const save = () => {
    const result = savePage({ ...draft, slug }, page?.id);
    if (notify(result, page ? "Page saved" : "Page created") && result.ok) {
      const next = toDraft(result.data);
      setDraft(next);
      setSaved(JSON.stringify(next));
      if (!page) router.replace(`/admin/pages/${result.data.id}`);
    }
  };

  const remove = () => {
    if (!page) return;
    if (notify(deletePage(page.id), "Page deleted")) router.replace("/admin/pages");
  };

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/pages", label: "All pages" }}
        title={page ? draft.title || "Untitled page" : "New page"}
        subtitle={
          page ? (
            <span className="flex flex-wrap items-center gap-2">
              <Badge tone={page.status === "PUBLISHED" ? "green" : "amber"}>{page.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
              Last saved {formatDate(page.updatedAt, true)}
              {dirty && <Badge tone="amber">Unsaved changes</Badge>}
            </span>
          ) : (
            "Pages are shown at their own address, e.g. /privacy-policy"
          )
        }
        actions={
          <>
            {page && page.status === "PUBLISHED" && (
              <ButtonLink href={`/${page.slug}`} variant="secondary">
                <ExternalLink className="h-4 w-4" /> View page
              </ButtonLink>
            )}
            {page && (
              <Button variant="secondary" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            )}
            <Button onClick={save} disabled={page ? !dirty : false}>
              <Save className="h-4 w-4" /> {page ? "Save changes" : "Create page"}
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card title="Page details">
            <div className="grid gap-4">
              <Field label="Title" required>
                <Input
                  value={draft.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    setDraft((d) => ({ ...d, title, slug: slugTouched ? d.slug : slugify(title) }));
                  }}
                  placeholder="e.g. Return & Refund Policy"
                />
              </Field>
              <Field label="Page address" hint={`The page opens at /${slug || "your-page"}`}>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-zinc-500">/</span>
                  <Input
                    value={draft.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", slugify(e.target.value));
                    }}
                    placeholder="return-policy"
                  />
                </div>
              </Field>
              <Field label="Short intro" hint="Shown under the title and used when the SEO description is empty">
                <Textarea rows={2} value={draft.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
              </Field>
            </div>
          </Card>

          <Card title="Content">
            <BlockEditor value={draft.blocks} onChange={(blocks) => set("blocks", blocks)} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Publishing">
            <div className="grid gap-4">
              <Field label="Status">
                <Select value={draft.status} onChange={(e) => set("status", e.target.value as Draft["status"])}>
                  <option value="PUBLISHED">Published (visible on the website)</option>
                  <option value="DRAFT">Draft (hidden)</option>
                </Select>
              </Field>
              <Field label="Footer link" hint="Where a link to this page appears in the website footer">
                <Select value={draft.footerGroup} onChange={(e) => set("footerGroup", e.target.value as Draft["footerGroup"])}>
                  <option value="legal">Legal links (bottom row)</option>
                  <option value="company">Help column</option>
                  <option value="none">No footer link</option>
                </Select>
              </Field>
              <Field label="Order in footer" hint="Smaller numbers come first">
                <Input type="number" value={draft.sortOrder} onChange={(e) => set("sortOrder", numberInput(e.target.value))} />
              </Field>
            </div>
          </Card>

          <Card title="SEO & AEO">
            <SeoFields
              value={draft.seo}
              onChange={(seo) => set("seo", seo)}
              path={`/${slug}`}
              fallbackTitle={draft.title}
              fallbackDescription={draft.excerpt}
            />
          </Card>
        </div>
      </div>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={remove}
        title="Delete this page?"
        message={`"${draft.title}" will be removed from the website and its footer link will disappear. This cannot be undone.`}
      />
    </div>
  );
}
