"use client";

import { useState } from "react";
import { saveSeoSettings } from "@/commerce/actions";
import type { SeoSettings } from "@/commerce/types";
import { ImagePicker } from "@/admin/components/ImagePicker";
import { Button, Card, Field, Input, Textarea, useNotify } from "@/admin/ui";

export function SiteDefaultsTab({ seo }: { seo: SeoSettings }) {
  // Draft starts from the saved settings; the parent re-mounts this tab after a reset.
  const [draft, setDraft] = useState<SeoSettings>(seo);
  const notify = useNotify();
  const set = <K extends keyof SeoSettings>(key: K, value: SeoSettings[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const dirty = JSON.stringify(draft) !== JSON.stringify(seo);

  const exampleTitle = (draft.titleTemplate || "%s").replace("%s", "Kids Bikes");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        notify(saveSeoSettings(draft), "SEO defaults saved");
      }}
      className="space-y-5"
    >
      <Card title="Site name and titles">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Site name" hint="Shown in search results and when links are shared">
            <Input value={draft.siteName} onChange={(e) => set("siteName", e.target.value)} />
          </Field>
          <Field label="Title template" hint={<>%s is replaced by the page title. Example: “{exampleTitle}”</>}>
            <Input value={draft.titleTemplate} onChange={(e) => set("titleTemplate", e.target.value)} placeholder="%s | HM Cycle Surat" />
          </Field>
        </div>
        <Field label="Default title (home page and pages without their own title)" className="mt-4">
          <Input value={draft.defaultTitle} onChange={(e) => set("defaultTitle", e.target.value)} />
        </Field>
        <Field label="Default meta description" hint={`${draft.defaultDescription.length}/160 characters`} className="mt-4">
          <Textarea rows={3} value={draft.defaultDescription} onChange={(e) => set("defaultDescription", e.target.value)} />
        </Field>
        <Field label="Default keywords" hint="Separate with commas" className="mt-4">
          <Textarea rows={2} value={draft.defaultKeywords} onChange={(e) => set("defaultKeywords", e.target.value)} />
        </Field>
      </Card>

      <Card title="Sharing and Google">
        <Field label="Default share image" hint="Used on WhatsApp, Facebook and X when a page has no image. 1200 × 630 px works best.">
          <ImagePicker value={draft.ogImage} onChange={(url) => set("ogImage", url)} />
        </Field>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Website address" hint="Your live domain, e.g. https://hmcycle.com. Used for the sitemap and share links.">
            <Input value={draft.siteUrl} onChange={(e) => set("siteUrl", e.target.value)} placeholder="https://" />
          </Field>
          <Field
            label="Google Search Console verification"
            hint={<>Paste only the <code>content</code> value from Google’s HTML tag.</>}
          >
            <Input value={draft.googleVerification} onChange={(e) => set("googleVerification", e.target.value)} />
          </Field>
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!dirty}>Save defaults</Button>
        {dirty && (
          <Button type="button" variant="ghost" onClick={() => setDraft(seo)}>
            Discard changes
          </Button>
        )}
      </div>
    </form>
  );
}
