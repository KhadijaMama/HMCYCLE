"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { useCatalog } from "@/commerce/catalog";
import { HOME_SECTION_TYPES, PRODUCT_SOURCES, SECTION_ICONS, blankBanner, blankItem, blankSlide } from "@/commerce/content";
import { sectionProducts } from "@/commerce/content-products";
import type { HomeSection, ProductSource, SectionItem } from "@/commerce/types";
import { ImagePicker } from "@/admin/components/ImagePicker";
import { Badge, Checkbox, Field, Input, Select, Textarea, numberInput } from "@/admin/ui";
import { ProductImage } from "@/components/shop/ProductImage";
import { formatPrice } from "@/lib/utils";
import { LinkInput, ListEditor, move } from "./fields";

type Update = (patch: Partial<HomeSection>) => void;

/** Editor for one home page section. */
export function SectionForm({ section, onChange }: { section: HomeSection; onChange: Update }) {
  const meta = HOME_SECTION_TYPES[section.type];
  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="lime">{meta.label}</Badge>
          {!section.enabled && <Badge tone="gray">Hidden</Badge>}
        </div>
        <p className="mt-1.5 text-xs text-zinc-500">{meta.description}</p>
      </div>

      <CommonFields section={section} onChange={onChange} />

      {section.type === "products" && <ProductsFields section={section} onChange={onChange} />}
      {section.type === "hero" && <HeroFields section={section} onChange={onChange} />}
      {section.type === "promo" && <PromoFields section={section} onChange={onChange} />}
      {(section.type === "trust" || section.type === "why" || section.type === "stats" || section.type === "reviews") && (
        <ItemsFields section={section} onChange={onChange} />
      )}
      {(section.type === "text" || section.type === "cta" || section.type === "video" || section.type === "newsletter") && (
        <ContentFields section={section} onChange={onChange} />
      )}
      <DataSourceNote section={section} onChange={onChange} />
    </div>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="border-b border-zinc-100 pb-2 text-sm font-semibold text-zinc-900">{children}</h3>;
}

function CommonFields({ section, onChange }: { section: HomeSection; onChange: Update }) {
  const showHeading = section.type !== "hero" && section.type !== "trust";
  return (
    <div className="space-y-4">
      <SubHeading>Display</SubHeading>
      <Checkbox checked={section.enabled} onChange={(v) => onChange({ enabled: v })} label="Show this section on the home page" />
      {showHeading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Small label above the title" hint="e.g. Just landed">
            <Input value={section.eyebrow} onChange={(e) => onChange({ eyebrow: e.target.value })} />
          </Field>
          <Field label="Title">
            <Input value={section.title} onChange={(e) => onChange({ title: e.target.value })} />
          </Field>
          <Field label="Subtitle" className="sm:col-span-2">
            <Input value={section.subtitle} onChange={(e) => onChange({ subtitle: e.target.value })} />
          </Field>
        </div>
      ) : (
        <Field label="Name (only shown here in the admin)">
          <Input value={section.title} onChange={(e) => onChange({ title: e.target.value })} />
        </Field>
      )}
      <Field label="Background">
        <Select value={section.background} onChange={(e) => onChange({ background: e.target.value as HomeSection["background"] })}>
          <option value="default">Default (black)</option>
          <option value="surface">Dark grey panel</option>
          <option value="accent">Lime (brand colour)</option>
        </Select>
      </Field>
    </div>
  );
}

function ProductsFields({ section, onChange }: { section: HomeSection; onChange: Update }) {
  const { catalog, state, ready } = useCatalog();
  const preview = useMemo(() => (ready ? sectionProducts(catalog, section) : []), [catalog, section, ready]);
  const categories = state.categories.filter((c) => c.active);
  const brands = state.brands.filter((b) => b.active);

  return (
    <div className="space-y-4">
      <SubHeading>Products</SubHeading>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Which products">
          <Select value={section.source} onChange={(e) => onChange({ source: e.target.value as ProductSource })}>
            {(Object.keys(PRODUCT_SOURCES) as ProductSource[]).map((s) => (
              <option key={s} value={s}>{PRODUCT_SOURCES[s]}</option>
            ))}
          </Select>
        </Field>
        {section.source === "category" && (
          <Field label="Category">
            <Select value={section.categorySlug} onChange={(e) => onChange({ categorySlug: e.target.value })}>
              <option value="">Choose a category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{c.parentId ? `— ${c.name}` : c.name}</option>
              ))}
            </Select>
          </Field>
        )}
        {section.source === "brand" && (
          <Field label="Brand">
            <Select value={section.brandSlug} onChange={(e) => onChange({ brandSlug: e.target.value })}>
              <option value="">Choose a brand</option>
              {brands.map((b) => (
                <option key={b.id} value={b.slug}>{b.name}</option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="How many to show" hint="1 to 24">
          <Input
            type="number"
            min={1}
            max={24}
            value={section.limit}
            onChange={(e) => onChange({ limit: Math.min(24, Math.max(1, numberInput(e.target.value))) })}
          />
        </Field>
        <Field label="Layout">
          <Select value={section.layout} onChange={(e) => onChange({ layout: e.target.value as HomeSection["layout"] })}>
            <option value="rail">Swipe row (one line)</option>
            <option value="grid">Grid (several rows)</option>
          </Select>
        </Field>
      </div>

      {section.source === "manual" && <ManualPicker section={section} onChange={onChange} />}

      <div>
        <p className="mb-2 text-xs font-semibold text-zinc-700">Preview: {preview.length} product{preview.length === 1 ? "" : "s"} will show</p>
        {preview.length === 0 ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            No products match. The section is hidden on the site until products match.
          </p>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {preview.map((p) => (
              <div key={p.id} className="w-24 shrink-0">
                <div className="aspect-square overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
                  <ProductImage src={p.image} alt="" />
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] leading-tight text-zinc-700">{p.name}</p>
                <p className="text-[11px] font-semibold text-zinc-900">{formatPrice(p.price)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ManualPicker({ section, onChange }: { section: HomeSection; onChange: Update }) {
  const { catalog } = useCatalog();
  const [query, setQuery] = useState("");
  const chosen = section.productIds
    .map((id) => catalog.products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const q = query.trim().toLowerCase();
  const results = q
    ? catalog.products
        .filter((p) => !section.productIds.includes(p.id) && (p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)))
        .slice(0, 8)
    : [];

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 p-3">
      <p className="text-xs font-semibold text-zinc-700">Hand-picked products ({chosen.length})</p>
      <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or SKU to add" />
      {results.length > 0 && (
        <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
          {results.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onChange({ productIds: [...section.productIds, p.id] });
                setQuery("");
              }}
              className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-zinc-50"
            >
              <div className="h-9 w-9 shrink-0 overflow-hidden rounded bg-zinc-100">
                <ProductImage src={p.image} alt="" />
              </div>
              <span className="min-w-0 flex-1 truncate text-sm text-zinc-800">{p.name}</span>
              <Plus className="h-4 w-4 text-zinc-500" />
            </button>
          ))}
        </div>
      )}
      {chosen.length === 0 ? (
        <p className="text-xs text-zinc-500">No products picked yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {chosen.map((p, i) => (
            <li key={p.id} className="flex items-center gap-2 rounded-lg bg-zinc-50 px-2 py-1.5">
              <div className="h-9 w-9 shrink-0 overflow-hidden rounded bg-zinc-100">
                <ProductImage src={p.image} alt="" />
              </div>
              <span className="min-w-0 flex-1 truncate text-sm text-zinc-800">{p.name}</span>
              <button type="button" disabled={i === 0} className="px-1 text-xs text-zinc-500 disabled:opacity-30" onClick={() => onChange({ productIds: move(section.productIds, i, i - 1) })} aria-label="Move up">↑</button>
              <button type="button" disabled={i === chosen.length - 1} className="px-1 text-xs text-zinc-500 disabled:opacity-30" onClick={() => onChange({ productIds: move(section.productIds, i, i + 1) })} aria-label="Move down">↓</button>
              <button type="button" onClick={() => onChange({ productIds: section.productIds.filter((id) => id !== p.id) })} aria-label="Remove">
                <X className="h-4 w-4 text-red-600" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function HeroFields({ section, onChange }: { section: HomeSection; onChange: Update }) {
  return (
    <div className="space-y-4">
      <SubHeading>Slides</SubHeading>
      <Field label="Change slide every (seconds)" hint="0 turns automatic sliding off">
        <Input type="number" min={0} max={30} value={section.autoplaySeconds} onChange={(e) => onChange({ autoplaySeconds: Math.max(0, numberInput(e.target.value)) })} />
      </Field>
      <ListEditor
        items={section.slides}
        onChange={(slides) => onChange({ slides })}
        onAdd={() => onChange({ slides: [...section.slides, blankSlide()] })}
        addLabel="Add slide"
        itemLabel={(s) => s.title || "Untitled slide"}
        render={(s, update) => (
          <>
            <Field label="Photo" hint="Wide photo, at least 1600 px across">
              <ImagePicker value={s.image} onChange={(image) => update({ image })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Small label"><Input value={s.eyebrow} onChange={(e) => update({ eyebrow: e.target.value })} /></Field>
              <Field label="Headline"><Input value={s.title} onChange={(e) => update({ title: e.target.value })} /></Field>
              <Field label="Text" className="sm:col-span-2"><Textarea rows={2} value={s.text} onChange={(e) => update({ text: e.target.value })} /></Field>
              <Field label="Main button text"><Input value={s.primaryLabel} onChange={(e) => update({ primaryLabel: e.target.value })} /></Field>
              <Field label="Main button link"><LinkInput value={s.primaryHref} onChange={(primaryHref) => update({ primaryHref })} /></Field>
              <Field label="Second button text" hint="Leave empty to hide"><Input value={s.secondaryLabel} onChange={(e) => update({ secondaryLabel: e.target.value })} /></Field>
              <Field label="Second button link"><LinkInput value={s.secondaryHref} onChange={(secondaryHref) => update({ secondaryHref })} /></Field>
            </div>
          </>
        )}
      />
    </div>
  );
}

function PromoFields({ section, onChange }: { section: HomeSection; onChange: Update }) {
  return (
    <div className="space-y-4">
      <SubHeading>Banners</SubHeading>
      <p className="text-xs text-zinc-500">One to three banners look best. They show side by side on large screens.</p>
      <ListEditor
        items={section.banners}
        onChange={(banners) => onChange({ banners })}
        onAdd={() => onChange({ banners: [...section.banners, blankBanner()] })}
        addLabel="Add banner"
        itemLabel={(b) => b.title || "Untitled banner"}
        render={(b, update) => (
          <>
            <Field label="Image">
              <ImagePicker value={b.image} onChange={(image) => update({ image })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Small label"><Input value={b.eyebrow} onChange={(e) => update({ eyebrow: e.target.value })} /></Field>
              <Field label="Title"><Input value={b.title} onChange={(e) => update({ title: e.target.value })} /></Field>
              <Field label="Text" className="sm:col-span-2"><Textarea rows={2} value={b.text} onChange={(e) => update({ text: e.target.value })} /></Field>
              <Field label="Button text"><Input value={b.buttonLabel} onChange={(e) => update({ buttonLabel: e.target.value })} /></Field>
              <Field label="Button link"><LinkInput value={b.href} onChange={(href) => update({ href })} /></Field>
            </div>
          </>
        )}
      />
    </div>
  );
}

const ITEM_COPY: Record<string, { heading: string; add: string; value?: string; valueHint?: string; title: string; text: string; icon: boolean }> = {
  trust: { heading: "Trust points", add: "Add point", title: "Title", text: "Short text", icon: true },
  why: { heading: "Benefit cards", add: "Add benefit", title: "Title", text: "Description", icon: true },
  stats: { heading: "Numbers", add: "Add number", value: "Number", valueHint: "e.g. 25,000+", title: "Label", text: "Small text", icon: true },
  reviews: { heading: "Reviews", add: "Add review", value: "Rating (1–5)", title: "Customer name and area", text: "Review text", icon: false },
};

function ItemsFields({ section, onChange }: { section: HomeSection; onChange: Update }) {
  const copy = ITEM_COPY[section.type];
  const isReview = section.type === "reviews";
  return (
    <div className="space-y-4">
      <SubHeading>{copy.heading}</SubHeading>
      <ListEditor<SectionItem>
        items={section.items}
        onChange={(items) => onChange({ items })}
        onAdd={() => onChange({ items: [...section.items, blankItem(isReview ? { icon: "", value: "5", title: "Customer name" } : {})] })}
        addLabel={copy.add}
        itemLabel={(item) => item.title || "Untitled"}
        render={(item, update) => (
          <div className="grid gap-3 sm:grid-cols-2">
            {copy.icon && (
              <Field label="Icon">
                <Select value={item.icon} onChange={(e) => update({ icon: e.target.value })}>
                  {!SECTION_ICONS.includes(item.icon as (typeof SECTION_ICONS)[number]) && <option value={item.icon}>{item.icon || "None"}</option>}
                  {SECTION_ICONS.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </Select>
              </Field>
            )}
            {copy.value &&
              (isReview ? (
                <Field label={copy.value}>
                  <Select value={item.value || "5"} onChange={(e) => update({ value: e.target.value })}>
                    {["5", "4", "3", "2", "1"].map((r) => (
                      <option key={r} value={r}>{"★".repeat(Number(r))} ({r})</option>
                    ))}
                  </Select>
                </Field>
              ) : (
                <Field label={copy.value} hint={copy.valueHint}>
                  <Input value={item.value} onChange={(e) => update({ value: e.target.value })} />
                </Field>
              ))}
            <Field label={copy.title} className={copy.icon && copy.value ? "sm:col-span-2" : ""}>
              <Input value={item.title} onChange={(e) => update({ title: e.target.value })} />
            </Field>
            <Field label={copy.text} className="sm:col-span-2">
              <Textarea rows={isReview ? 3 : 2} value={item.text} onChange={(e) => update({ text: e.target.value })} />
            </Field>
          </div>
        )}
      />
    </div>
  );
}

function ContentFields({ section, onChange }: { section: HomeSection; onChange: Update }) {
  const t = section.type;
  return (
    <div className="space-y-4">
      <SubHeading>Content</SubHeading>
      {(t === "text" || t === "cta") && (
        <Field label="Text">
          <Textarea rows={4} value={section.body} onChange={(e) => onChange({ body: e.target.value })} />
        </Field>
      )}
      {t === "video" && (
        <Field label="YouTube link" hint="e.g. https://www.youtube.com/watch?v=… The section stays hidden until a link is added.">
          <Input value={section.videoUrl} onChange={(e) => onChange({ videoUrl: e.target.value })} placeholder="https://www.youtube.com/watch?v=" />
        </Field>
      )}
      {t === "newsletter" && (
        <p className="rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
          Visitors enter their name and WhatsApp number. Each signup appears as a chat in{" "}
          <Link href="/admin/whatsapp" className="font-medium text-zinc-900 underline">WhatsApp</Link>, so you can send them offers.
        </p>
      )}
      {(t === "text" || t === "cta") && (
        <Field label="Image (optional)">
          <ImagePicker value={section.image} onChange={(image) => onChange({ image })} />
        </Field>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Button text" hint={t === "newsletter" ? "e.g. Subscribe" : "Leave empty to hide the button"}>
          <Input value={section.buttonLabel} onChange={(e) => onChange({ buttonLabel: e.target.value })} />
        </Field>
        {t !== "newsletter" && (
          <Field label="Button link">
            <LinkInput value={section.buttonHref} onChange={(buttonHref) => onChange({ buttonHref })} />
          </Field>
        )}
      </div>
    </div>
  );
}

const SOURCE_NOTES: Partial<Record<HomeSection["type"], { text: string; href: string; link: string }>> = {
  categories: { text: "Shows active top-level categories that have products, with their images.", href: "/admin/categories", link: "Manage categories" },
  brands: { text: "Shows active brands that have products.", href: "/admin/brands", link: "Manage brands" },
  offers: { text: "Shows coupons that are active and valid today. The section hides itself when there are none.", href: "/admin/coupons", link: "Manage coupons" },
  age: { text: "Shows the age groups (toddler to adult) with how many products fit each one. Product ages are set on each product.", href: "/admin/products", link: "Manage products" },
  stores: { text: "Shows your shop locations with address, phone and directions.", href: "/admin/locations", link: "Manage stores" },
  blog: { text: "Shows the newest published blog posts.", href: "/admin/blog", link: "Manage blog" },
};

function DataSourceNote({ section, onChange }: { section: HomeSection; onChange: Update }) {
  const note = SOURCE_NOTES[section.type];
  if (!note) return null;
  return (
    <div className="space-y-4">
      <SubHeading>Where the content comes from</SubHeading>
      <p className="text-sm text-zinc-600">
        {note.text}{" "}
        <Link href={note.href} className="font-medium text-zinc-900 underline">{note.link}</Link>
      </p>
      {section.type === "blog" && (
        <Field label="How many posts" hint="1 to 6">
          <Input type="number" min={1} max={6} value={section.limit} onChange={(e) => onChange({ limit: Math.min(6, Math.max(1, numberInput(e.target.value))) })} />
        </Field>
      )}
    </div>
  );
}
