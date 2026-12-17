"use client";

import { useState } from "react";
import { Copy, Truck, X } from "lucide-react";
import { saveAnnouncement, savePopup, saveSocialLinks } from "@/commerce/actions";
import { useCommerce } from "@/commerce/store";
import type { AnnouncementBar, PopupConfig, SocialLinks } from "@/commerce/types";
import { ImagePicker } from "@/admin/components/ImagePicker";
import { Badge, Button, Card, Checkbox, Field, Input, Select, Textarea, numberInput, useNotify } from "@/admin/ui";
import { ProductImage } from "@/components/shop/ProductImage";
import { LinkInput } from "./fields";

function SaveBar({ dirty, onSave, onDiscard }: { dirty: boolean; onSave: () => void; onDiscard: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {dirty && <Badge tone="amber">Unsaved changes</Badge>}
      <Button variant="secondary" disabled={!dirty} onClick={onDiscard}>Discard</Button>
      <Button disabled={!dirty} onClick={onSave}>Save</Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Popup                                                               */
/* ------------------------------------------------------------------ */

export function PopupEditor({ initial }: { initial: PopupConfig }) {
  const notify = useNotify();
  const state = useCommerce();
  const [form, setForm] = useState<PopupConfig>(initial);
  const set = <K extends keyof PopupConfig>(key: K, value: PopupConfig[K]) => setForm((f) => ({ ...f, [key]: value }));
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const coupons = state.coupons.filter((c) => c.active);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <Card title="Popup offer" actions={<SaveBar dirty={dirty} onSave={() => notify(savePopup(form), "Popup saved")} onDiscard={() => setForm(initial)} />}>
        <div className="space-y-5">
          <Checkbox
            checked={form.enabled}
            onChange={(v) => set("enabled", v)}
            label="Show the popup to visitors"
            hint="Visitors who close it won't see it again until their next visit (when set to once per visit)."
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Show on">
              <Select value={form.showOn} onChange={(e) => set("showOn", e.target.value as PopupConfig["showOn"])}>
                <option value="home">Home page only</option>
                <option value="all">Every page</option>
              </Select>
            </Field>
            <Field label="Wait before showing" hint="Seconds after the page opens">
              <Input type="number" min={0} max={120} value={form.delaySeconds} onChange={(e) => set("delaySeconds", Math.max(0, numberInput(e.target.value)))} />
            </Field>
            <Field label="How often">
              <Select value={form.frequency} onChange={(e) => set("frequency", e.target.value as PopupConfig["frequency"])}>
                <option value="session">Once per visit</option>
                <option value="once">Only the first visit ever</option>
                <option value="always">Every time a page opens</option>
              </Select>
            </Field>
          </div>
          <Field label="Image">
            <ImagePicker value={form.image} onChange={(url) => set("image", url)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Small label" hint="e.g. Welcome offer">
              <Input value={form.eyebrow} onChange={(e) => set("eyebrow", e.target.value)} />
            </Field>
            <Field label="Title">
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} />
            </Field>
            <Field label="Text" className="sm:col-span-2">
              <Textarea rows={3} value={form.text} onChange={(e) => set("text", e.target.value)} />
            </Field>
            <Field label="Coupon code" hint="Shown with a copy button. Leave empty for no code.">
              <Input list="popup-coupons" value={form.couponCode} onChange={(e) => set("couponCode", e.target.value.toUpperCase())} />
              <datalist id="popup-coupons">
                {coupons.map((c) => (
                  <option key={c.id} value={c.code}>{c.description}</option>
                ))}
              </datalist>
            </Field>
            <div />
            <Field label="Button text">
              <Input value={form.buttonLabel} onChange={(e) => set("buttonLabel", e.target.value)} />
            </Field>
            <Field label="Button link">
              <LinkInput value={form.buttonHref} onChange={(v) => set("buttonHref", v)} />
            </Field>
          </div>
          {form.couponCode && !state.coupons.some((c) => c.code === form.couponCode && c.active) && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              No active coupon has the code {form.couponCode}. Customers will get an error if they use it. Create it in Coupons first.
            </p>
          )}
        </div>
      </Card>

      <div className="space-y-2 lg:sticky lg:top-4 lg:self-start">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Preview</p>
        <div className="rounded-2xl bg-zinc-800 p-4">
          <div className="relative mx-auto max-w-sm overflow-hidden rounded-3xl border border-white/10 bg-[#0c0c0e] text-white shadow-2xl">
            <span className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-1.5 text-white/80">
              <X className="h-4 w-4" />
            </span>
            {form.image && (
              <div className="aspect-[16/10] bg-black">
                <ProductImage src={form.image} alt="" />
              </div>
            )}
            <div className="space-y-3 p-5">
              {form.eyebrow && <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#c8ff00]">{form.eyebrow}</p>}
              <p className="text-xl font-semibold leading-tight">{form.title || "Popup title"}</p>
              {form.text && <p className="text-sm text-white/60">{form.text}</p>}
              {form.couponCode && (
                <div className="flex items-center justify-between rounded-xl border border-dashed border-[#c8ff00]/60 px-4 py-2.5">
                  <span className="font-mono text-sm font-bold tracking-widest text-[#c8ff00]">{form.couponCode}</span>
                  <span className="flex items-center gap-1 text-xs text-white/70">
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </span>
                </div>
              )}
              {form.buttonLabel && (
                <span className="block rounded-full bg-[#c8ff00] py-3 text-center text-xs font-bold uppercase tracking-[0.2em] text-black">
                  {form.buttonLabel}
                </span>
              )}
            </div>
          </div>
        </div>
        {!form.enabled && <p className="text-xs text-zinc-500">The popup is turned off, so visitors won&apos;t see it.</p>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Announcement bar                                                    */
/* ------------------------------------------------------------------ */

export function AnnouncementEditor({ initial }: { initial: AnnouncementBar }) {
  const notify = useNotify();
  const [form, setForm] = useState<AnnouncementBar>(initial);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  return (
    <Card title="Announcement bar" actions={<SaveBar dirty={dirty} onSave={() => notify(saveAnnouncement(form), "Announcement bar saved")} onDiscard={() => setForm(initial)} />}>
      <div className="space-y-5">
        <p className="text-sm text-zinc-500">The thin lime strip at the very top of every page.</p>
        <Checkbox checked={form.enabled} onChange={(v) => setForm({ ...form, enabled: v })} label="Show the announcement bar" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Text" hint="Keep it short so it fits on phones" className="sm:col-span-2">
            <Input value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} maxLength={140} />
          </Field>
          <Field label="Link (optional)" hint="Where the bar goes when tapped">
            <LinkInput value={form.link} onChange={(link) => setForm({ ...form, link })} />
          </Field>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Preview</p>
          {form.enabled && form.text ? (
            <div className="overflow-hidden rounded-lg bg-[#c8ff00] px-4 py-1.5 text-center text-[11px] font-semibold text-black">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5" /> {form.text}
              </span>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">Hidden.</p>
          )}
        </div>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Social links                                                        */
/* ------------------------------------------------------------------ */

export function SocialEditor({ initial }: { initial: SocialLinks }) {
  const notify = useNotify();
  const [form, setForm] = useState<SocialLinks>(initial);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const badUrl = (v: string) => v.trim() !== "" && !/^https?:\/\//.test(v.trim());

  const save = () => {
    const cleaned: SocialLinks = {
      instagram: form.instagram.trim(),
      facebook: form.facebook.trim(),
      youtube: form.youtube.trim(),
      whatsapp: form.whatsapp.replace(/\D/g, ""),
    };
    if (badUrl(cleaned.instagram) || badUrl(cleaned.facebook) || badUrl(cleaned.youtube)) {
      notify({ ok: false, error: "Social links must start with https://" }, "");
      return;
    }
    notify(saveSocialLinks(cleaned), "Social links saved");
  };

  return (
    <Card title="Social links" actions={<SaveBar dirty={dirty} onSave={save} onDiscard={() => setForm(initial)} />}>
      <div className="space-y-5">
        <p className="text-sm text-zinc-500">Shown in the footer and used by search engines to connect your profiles. Leave a field empty to hide it.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Instagram" hint={badUrl(form.instagram) ? "Must start with https://" : undefined}>
            <Input value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} placeholder="https://instagram.com/hmcycle" />
          </Field>
          <Field label="Facebook" hint={badUrl(form.facebook) ? "Must start with https://" : undefined}>
            <Input value={form.facebook} onChange={(e) => setForm({ ...form, facebook: e.target.value })} placeholder="https://facebook.com/hmcycle" />
          </Field>
          <Field label="YouTube" hint={badUrl(form.youtube) ? "Must start with https://" : undefined}>
            <Input value={form.youtube} onChange={(e) => setForm({ ...form, youtube: e.target.value })} placeholder="https://youtube.com/@hmcycle" />
          </Field>
          <Field label="WhatsApp number" hint="Digits with country code, e.g. 919876500000. Used for the WhatsApp link in the footer.">
            <Input inputMode="numeric" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value.replace(/\D/g, "") })} placeholder="919876500000" />
          </Field>
        </div>
      </div>
    </Card>
  );
}
