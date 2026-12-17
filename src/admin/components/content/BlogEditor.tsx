"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, ExternalLink, Save, Trash2 } from "lucide-react";
import { deleteBlogPost, saveBlogPost } from "@/commerce/actions";
import { emptySeo, readingMinutes, slugify } from "@/commerce/content";
import { useCommerce } from "@/commerce/store";
import type { BlogPost } from "@/commerce/types";
import { BlockEditor } from "@/admin/components/content/BlockEditor";
import { ImagePicker } from "@/admin/components/ImagePicker";
import { SeoFields } from "@/admin/components/SeoFields";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  Checkbox,
  ConfirmModal,
  Field,
  Input,
  PageHeader,
  Select,
  Textarea,
  formatDate,
  useNotify,
} from "@/admin/ui";

type Draft = Omit<BlogPost, "id" | "createdAt" | "updatedAt">;

function toDraft(post?: BlogPost): Draft {
  if (!post) {
    return {
      title: "",
      slug: "",
      excerpt: "",
      cover: "",
      category: "Buying Guides",
      tags: [],
      author: "HM Cycle Team",
      blocks: [],
      status: "DRAFT",
      featured: false,
      publishedAt: "",
      seo: emptySeo(),
    };
  }
  const { id, createdAt, updatedAt, ...rest } = post;
  void id;
  void createdAt;
  void updatedAt;
  return structuredClone(rest);
}

/** yyyy-mm-dd in local time, for the date input. */
function dateValue(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Create or edit a blog post. Key it by post id so the draft resets per post. */
export function BlogEditor({ post }: { post?: BlogPost }) {
  const router = useRouter();
  const notify = useNotify();
  const state = useCommerce();
  const [draft, setDraft] = useState<Draft>(() => toDraft(post));
  const [saved, setSaved] = useState(() => JSON.stringify(toDraft(post)));
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [tagsText, setTagsText] = useState(() => (post?.tags ?? []).join(", "));
  const [confirmDelete, setConfirmDelete] = useState(false);

  const categories = useMemo(
    () => Array.from(new Set(state.content.blogPosts.map((p) => p.category).filter(Boolean))).sort(),
    [state.content.blogPosts],
  );

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const dirty = JSON.stringify(draft) !== saved;
  const slug = draft.slug || slugify(draft.title);
  const minutes = readingMinutes(draft.blocks);

  const save = () => {
    const result = saveBlogPost({ ...draft, slug }, post?.id);
    if (notify(result, post ? "Post saved" : "Post created") && result.ok) {
      const next = toDraft(result.data);
      setDraft(next);
      setSaved(JSON.stringify(next));
      if (!post) router.replace(`/admin/blog/${result.data.id}`);
    }
  };

  const remove = () => {
    if (!post) return;
    if (notify(deleteBlogPost(post.id), "Post deleted")) router.replace("/admin/blog");
  };

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/blog", label: "All posts" }}
        title={post ? draft.title || "Untitled post" : "New blog post"}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {post && (
              <Badge tone={post.status === "PUBLISHED" ? "green" : "amber"}>{post.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> {minutes} min read
            </span>
            {post && <>· Last saved {formatDate(post.updatedAt, true)}</>}
            {post && dirty && <Badge tone="amber">Unsaved changes</Badge>}
          </span>
        }
        actions={
          <>
            {post && post.status === "PUBLISHED" && (
              <ButtonLink href={`/blog/${post.slug}`} variant="secondary">
                <ExternalLink className="h-4 w-4" /> View post
              </ButtonLink>
            )}
            {post && (
              <Button variant="secondary" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            )}
            <Button onClick={save} disabled={post ? !dirty : false}>
              <Save className="h-4 w-4" /> {post ? "Save changes" : "Create post"}
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card title="Post details">
            <div className="grid gap-4">
              <Field label="Title" required>
                <Input
                  value={draft.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    setDraft((d) => ({ ...d, title, slug: slugTouched ? d.slug : slugify(title) }));
                  }}
                  placeholder="e.g. Cycle size chart by age"
                />
              </Field>
              <Field label="Post address" hint={`The post opens at /blog/${slug || "your-post"}`}>
                <div className="flex items-center gap-2">
                  <span className="whitespace-nowrap text-sm text-zinc-500">/blog/</span>
                  <Input
                    value={draft.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", slugify(e.target.value));
                    }}
                  />
                </div>
              </Field>
              <Field label="Summary" hint="Shown on blog cards and used when the SEO description is empty">
                <Textarea rows={2} value={draft.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
              </Field>
              <Field label="Cover image">
                <ImagePicker value={draft.cover} onChange={(cover) => set("cover", cover)} />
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
                  <option value="PUBLISHED">Published (visible on the blog)</option>
                  <option value="DRAFT">Draft (hidden)</option>
                </Select>
              </Field>
              <Field label="Publish date" hint="Empty = today when you save">
                <Input
                  type="date"
                  value={dateValue(draft.publishedAt)}
                  onChange={(e) => set("publishedAt", e.target.value ? new Date(`${e.target.value}T10:00:00`).toISOString() : "")}
                />
              </Field>
              <Checkbox checked={draft.featured} onChange={(v) => set("featured", v)} label="Feature at the top of the blog" />
              <Field label="Category">
                <Input list="blog-categories" value={draft.category} onChange={(e) => set("category", e.target.value)} />
                <datalist id="blog-categories">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
              <Field label="Tags" hint="Separate with commas">
                <Input
                  value={tagsText}
                  onChange={(e) => {
                    setTagsText(e.target.value);
                    set(
                      "tags",
                      e.target.value
                        .split(",")
                        .map((t) => t.trim())
                        .filter(Boolean),
                    );
                  }}
                  placeholder="kids, size guide, Surat"
                />
              </Field>
              <Field label="Author">
                <Input value={draft.author} onChange={(e) => set("author", e.target.value)} />
              </Field>
            </div>
          </Card>

          <Card title="SEO & AEO">
            <SeoFields
              value={draft.seo}
              onChange={(seo) => set("seo", seo)}
              path={`/blog/${slug}`}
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
        title="Delete this post?"
        message={`"${draft.title}" will be removed from the blog. This cannot be undone.`}
      />
    </div>
  );
}
